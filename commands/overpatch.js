const { ActionRowBuilder, ButtonBuilder, SlashCommandBuilder } = require('discord.js');
const { OverPatch, chunkPatchDescription } = require('../lib/overwatch/overpatch.js');
const { language } = require('../config.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('parche')
        .setDescription('Notas del parche más reciente de Overwatch'),
    async execute(interaction) {
        try {
            await interaction.deferReply({ ephemeral: true });

            const result = await OverPatch();

            if (!result) {
                return await interaction.editReply({
                    content: 'Se produjo un error al cargar los datos del parche.',
                    ephemeral: true
                });
            }

            const MAX_DESCRIPTION_LENGTH = 4096;
            const defaultPatchUrl = `https://overwatch.blizzard.com/${language}/news/patch-notes/live`;
            const chunks = chunkPatchDescription(result.description || '', MAX_DESCRIPTION_LENGTH);

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('Ver notas completas del parche')
                    .setStyle('Link')
                    .setURL(result.patchUrl || defaultPatchUrl)
            );

            if (chunks.length > 0) {
                for (let index = 0; index < chunks.length; index++) {
                    let chunk = chunks[index];

                    if (chunk.length > MAX_DESCRIPTION_LENGTH) {
                        chunk = chunk.slice(0, MAX_DESCRIPTION_LENGTH - 3) + '...';
                    }

                    const embed = {
                        description: chunk,
                        color: 0xffffff
                    };

                    if (index === 0) {
                        embed.author = {
                            name: 'Overwatch',
                            icon_url: 'https://images-ext-1.discordapp.net/external/4FuuxocaKy80RYDS27BxMgI_2KnunfafT0XMziE4vLY/https/cdn.patchbot.io/games/106/overwatch-2_1770906990_sm.webp?format=webp&width=240&height=240',
                            url: defaultPatchUrl
                        };
                        embed.url = result.patchUrl;
                        embed.title = `📝 ${result.date || 'Notas del parche de Overwatch'}`;

                        const payload = { embeds: [embed], ephemeral: true };
                        if (index === chunks.length - 1) {
                            payload.components = [row];
                        }
                        await interaction.editReply(payload);
                    } else {
                        const payload = { embeds: [embed], ephemeral: true };
                        if (index === chunks.length - 1) {
                            payload.components = [row];
                        }
                        await interaction.followUp(payload);
                    }
                }
            } else {
                const embed = {
                    author: {
                        name: 'Overwatch',
                        icon_url: 'https://images-ext-1.discordapp.net/external/4FuuxocaKy80RYDS27BxMgI_2KnunfafT0XMziE4vLY/https/cdn.patchbot.io/games/106/overwatch-2_1770906990_sm.webp?format=webp&width=240&height=240',
                        url: defaultPatchUrl
                    },
                    color: 0xffffff,
                    title: `📝 ${result.date || 'Notas del parche de Overwatch'}`,
                    description: 'No se encontraron notas del parche. Consulta el enlace para más información.',
                    url: result.patchUrl,
                    timestamp: new Date().toISOString()
                };

                await interaction.editReply({
                    embeds: [embed],
                    components: [row],
                    ephemeral: true
                });
            }
        } catch (error) {
            console.error('Error en comando parche:', error);

            const errorMessage = {
                content: 'Se ha producido un error al obtener las notas del parche. Inténtalo de nuevo en unos minutos.',
                ephemeral: true
            };

            if (interaction.deferred) {
                await interaction.editReply(errorMessage);
            } else {
                await interaction.reply(errorMessage);
            }
        }
    },
};
