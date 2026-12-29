const { SlashCommandBuilder } = require('discord.js');
const { OverPatch, sendPatchInteractionReply } = require('../lib/overwatch/overpatch.js');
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
                    content: 'Se produjo un error al cargar los datos del parche.'
                });
            }

            await sendPatchInteractionReply(interaction, result, language);
        } catch (error) {
            console.error('Error en comando parche:', error);

            const errorMessage = {
                content: 'Se ha producido un error al obtener las notas del parche. Inténtalo de nuevo en unos minutos.',
                ephemeral: true
            };

            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: errorMessage.content });
            } else {
                await interaction.reply(errorMessage);
            }
        }
    },
};
