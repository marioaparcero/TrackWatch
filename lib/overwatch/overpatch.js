const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder
} = require('discord.js');
const { Patch } = require('../model');
const get = require('../https/get');
const cheerio = require('cheerio');
const { formatHeroes, getEmoji } = require('../../utils/emojis');

// Config
const { overwatch, language } = require('../../config.json');

const MAX_DESCRIPTION_LENGTH = 4096;
const OVERWATCH_ICON_URL = 'https://images-ext-1.discordapp.net/external/4FuuxocaKy80RYDS27BxMgI_2KnunfafT0XMziE4vLY/https/cdn.patchbot.io/games/106/overwatch-2_1770906990_sm.webp?format=webp&width=240&height=240';

const OTHER_PATCHES_BUTTON_ID = 'overpatch_other_patches';
const SELECT_PATCH_MENU_ID = 'overpatch_select_patch';

const EMOJI_TANQUE = 'TANQUE <:tanque:979726195811811348>';
const EMOJI_DPS = 'DAÑO <:dps:979742754575896669>';
const EMOJI_APOYO = 'APOYO <:apoyo:979742776495312956>';

const truncateText = (text, maxLength) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength - 1).trimEnd() + '…';
};

const formatSectionTitle = (title) => {
    const cleanTitle = title.trim();
    const normalized = cleanTitle.toLowerCase();

    if (['tanque', 'tanques', 'tank', 'tanks'].includes(normalized)) return EMOJI_TANQUE;
    if (['daño', 'daños', 'damage'].includes(normalized)) return EMOJI_DPS;
    if (['apoyo', 'apoyos', 'support', 'supports'].includes(normalized)) return EMOJI_APOYO;

    return `✨ ${formatHeroes(cleanTitle)}`;
};

const buildPatchActionRow = (patchUrl, lang = language) => {
    const defaultPatchUrl = `https://overwatch.blizzard.com/${lang}/news/patch-notes/live`;

    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setLabel('Ver notas del parche')
            .setStyle(ButtonStyle.Link)
            .setURL(patchUrl || defaultPatchUrl),
        new ButtonBuilder()
            .setCustomId(OTHER_PATCHES_BUTTON_ID)
            .setLabel('Otros parches')
            .setStyle(ButtonStyle.Secondary)
    );
};

// Obtener HTML del cuerpo de parches para un año y mes concretos
const GetPatchData = async (lang, year, month) => {
    const options = {
        hostname: 'overwatch.blizzard.com',
        path: `/${lang}/news/patch-body/live/${year}/${month}/`,
        headers: {
            'User-Agent': 'Mozilla/5.0'
        }
    };
    return await get(options);
};

// Obtener el HTML del mes actual o del mes anterior si aún no hay parches este mes
const fetchLatestPatchHtml = async (lang) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');

    const currentHtml = await GetPatchData(lang, currentYear, currentMonth);
    if (currentHtml) {
        const $current = cheerio.load(currentHtml);
        if ($current('.PatchNotes-patch').length > 0) {
            return currentHtml;
        }
    }

    const prevDate = new Date(currentYear, now.getMonth() - 1, 1);
    const prevYear = prevDate.getFullYear();
    const prevMonth = String(prevDate.getMonth() + 1).padStart(2, '0');

    const prevHtml = await GetPatchData(lang, prevYear, prevMonth);
    if (prevHtml) {
        const $prev = cheerio.load(prevHtml);
        if ($prev('.PatchNotes-patch').length > 0) {
            return prevHtml;
        }
    }

    return null;
};

// Extraer resumen de todos los parches incluidos en el HTML de un mes
const extractMonthPatchSummaries = (patchhtml, year, month) => {
    if (!patchhtml) return [];

    const $ = cheerio.load(patchhtml);
    const summaries = [];

    $('.PatchNotes-patch').each((index, el) => {
        const $patch = $(el);
        const id = $patch.find('.anchor[id]').first().attr('id') || `patch-${year}-${month}-${index}`;
        const date = $patch.find('.PatchNotes-date').first().text().trim() || id.replace(/^patch-/, '');
        const title = $patch.find('.PatchNotes-patchTitle').first().text().trim() || '';

        const sectionTitles = [];
        $patch.find('.PatchNotes-section-generic_update > .PatchNotes-sectionTitle, .PatchNotes-section-hero_update > .PatchNotes-sectionTitle').each((_, titleEl) => {
            const text = $(titleEl).text().trim();
            if (!text) return;
            // Evitar saturar el resumen con nombres de rol sueltos
            const norm = text.toLowerCase();
            if (['tanque', 'tanques', 'tank', 'tanks', 'daño', 'daños', 'damage', 'apoyo', 'apoyos', 'support', 'supports'].includes(norm)) {
                return;
            }
            if (!sectionTitles.includes(text)) {
                sectionTitles.push(text);
            }
        });

        const summaryText = sectionTitles.length > 0
            ? sectionTitles.slice(0, 3).join(' · ')
            : (title || 'Notas del parche de Overwatch');

        summaries.push({
            value: `${year}-${month}:${index}`,
            id,
            date,
            title,
            description: truncateText(summaryText, 100),
            label: truncateText(date, 100),
            year,
            month,
            index
        });
    });

    return summaries;
};

// Listar los parches disponibles del mes actual y del mes anterior (máx. 25 opciones de Discord)
const listRecentPatches = async (lang = language) => {
    const now = new Date();
    const currentYear = String(now.getFullYear());
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');

    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevYear = String(prevDate.getFullYear());
    const prevMonth = String(prevDate.getMonth() + 1).padStart(2, '0');

    const [currentHtml, prevHtml] = await Promise.all([
        GetPatchData(lang, currentYear, currentMonth),
        GetPatchData(lang, prevYear, prevMonth)
    ]);

    const currentPatches = extractMonthPatchSummaries(currentHtml, currentYear, currentMonth);
    const prevPatches = extractMonthPatchSummaries(prevHtml, prevYear, prevMonth);

    return [...currentPatches, ...prevPatches].slice(0, 25);
};

// Extraer una lista <ul>/<li> de forma recursiva respetando la indentación en Markdown de Discord
const extractUlLines = ($, $ul, indent = 0) => {
    const lines = [];
    const prefix = '  '.repeat(indent) + '- ';

    $ul.children('li').each((_, li) => {
        const $li = $(li);
        const $clone = $li.clone();
        $clone.children('ul').remove();
        const rawText = $clone.text().replace(/\s+/g, ' ').trim();

        if (rawText) {
            const parts = rawText
                .split(/\s*•\s*/)
                .map(part => part.trim())
                .filter(Boolean);

            for (const part of parts) {
                lines.push(`${prefix}${part}`);
            }
        }

        $li.children('ul').each((__, nestedUl) => {
            lines.push(...extractUlLines($, $(nestedUl), indent + 1));
        });
    });

    return lines;
};

// Extraer listas <ul>/<li> de un contenedor con fallback a texto plano
const extractListLines = ($, $container, indent = 0) => {
    const lines = [];

    $container.children('ul').each((_, ul) => {
        lines.push(...extractUlLines($, $(ul), indent));
    });

    if (lines.length === 0) {
        const prefix = '  '.repeat(indent) + '- ';
        const fallbackText = $container.text().trim();
        if (fallbackText) {
            fallbackText.split('\n').forEach(line => {
                const cleaned = line.replace(/^•\s*/, '').trim();
                if (cleaned) {
                    lines.push(`${prefix}${cleaned}`);
                }
            });
        }
    }

    return lines;
};

// Extraer contenido de una descripción genérica (párrafos y listas en orden)
const extractDescriptionBlock = ($, $container) => {
    const lines = [];

    $container.children().each((_, child) => {
        const $child = $(child);
        const tag = (child.tagName || '').toLowerCase();

        if (tag === 'ul') {
            lines.push(...extractUlLines($, $child, 0));
        } else {
            const text = $child.text().replace(/\s+/g, ' ').trim();
            if (text) {
                lines.push(text);
            }
        }
    });

    if (lines.length === 0) {
        const text = $container.text().replace(/\s+/g, ' ').trim();
        if (text) {
            lines.push(text);
        }
    }

    return lines.join('\n');
};

// Parsear únicamente el parche indicado (por índice, ID de ancla o el más reciente del mes) desde el HTML de Blizzard
const parsePatchHtml = (patchhtml, lang = language, selector = null) => {
    if (!patchhtml) return null;

    const $ = cheerio.load(patchhtml);
    let $patch;

    if (typeof selector === 'number') {
        $patch = $('.PatchNotes-patch').eq(selector);
    } else if (typeof selector === 'string' && selector) {
        $patch = $(`#${selector}`).closest('.PatchNotes-patch');
    } else {
        $patch = $('.PatchNotes-patch').first();
    }

    if (!$patch || $patch.length === 0) {
        console.error('❌ No se encontró ningún contenedor .PatchNotes-patch en el HTML.');
        return null;
    }

    const conv = $patch.find('.anchor[id]').first().attr('id');
    if (!conv) {
        console.error('❌ No se encontró ningún atributo id con el formato patch-YYYY-MM-DD.');
        return null;
    }

    const rawDate = conv.replace(/^patch-/, '');
    const dateParts = rawDate.split('-');
    const year = dateParts[0] || new Date().getFullYear();
    const month = dateParts[1] || String(new Date().getMonth() + 1).padStart(2, '0');

    const patchUrl = `https://overwatch.blizzard.com/${lang}/news/patch-notes/live/${year}/${month}/#${conv}`;
    const datePatch = $patch.find('.PatchNotes-date').first().text().trim() || 'Fecha no disponible';
    const patchTitle = $patch.find('.PatchNotes-patchTitle').first().text().trim() || '';

    const hasHeroUpdates = $patch.find('.PatchNotesHeroUpdate').length > 0;
    let descriptionEmbed = '';

    if (hasHeroUpdates) {
        let pendingCategoryTitle = null;

        $patch.find('.PatchNotes-section').each((_, sectionEl) => {
            const $section = $(sectionEl);
            const sectionTitle = $section.find('.PatchNotes-sectionTitle').first().text().trim();
            const $heroUpdates = $section.find('.PatchNotesHeroUpdate');

            if ($heroUpdates.length === 0) {
                if ($section.hasClass('PatchNotes-section-generic_update') && sectionTitle) {
                    pendingCategoryTitle = sectionTitle;
                } else {
                    pendingCategoryTitle = null;
                }
                return;
            }

            if (pendingCategoryTitle) {
                descriptionEmbed += `## ${pendingCategoryTitle}\n`;
                pendingCategoryTitle = null;
            }

            if (sectionTitle) {
                descriptionEmbed += `## ${formatSectionTitle(sectionTitle)}\n`;
            }

            $heroUpdates.each((__, heroEl) => {
                const $hero = $(heroEl);
                const heroName = $hero.find('.PatchNotesHeroUpdate-name').first().text().trim();
                if (!heroName) return;

                const emoji = getEmoji(heroName);
                descriptionEmbed += `### ${emoji ? `${emoji} ` : ''}${heroName}\n`;

                // Cambios generales del héroe (salud, armadura, etc.)
                const $generalUpdates = $hero.find('.PatchNotesHeroUpdate-generalUpdates');
                if ($generalUpdates.length > 0) {
                    const generalLines = extractListLines($, $generalUpdates);
                    if (generalLines.length > 0) {
                        descriptionEmbed += `${generalLines.join('\n')}\n`;
                    }
                }

                // Cambios por habilidad
                const $abilities = $hero.find('.PatchNotesHeroUpdate-abilitiesList .PatchNotesAbilityUpdate');
                $abilities.each((___, abilityEl) => {
                    const $ability = $(abilityEl);
                    const abilityName = $ability.find('.PatchNotesAbilityUpdate-name').first().text().trim() || 'Habilidad';
                    const $detailList = $ability.find('.PatchNotesAbilityUpdate-detailList');
                    const detailLines = extractListLines($, $detailList, 1);

                    descriptionEmbed += `- **__${abilityName}__**\n`;
                    if (detailLines.length > 0) {
                        descriptionEmbed += `${detailLines.join('\n')}\n`;
                    }
                });

                descriptionEmbed += '\n';
            });
        });
    } else {
        // Parche sin actualizaciones de héroes (corrección de errores, actualización rápida, etc.)
        $patch.find('.PatchNotes-section').each((_, sectionEl) => {
            const $section = $(sectionEl);
            const sectionTitle = $section.find('.PatchNotes-sectionTitle').first().text().trim();
            const $desc = $section.find('.PatchNotes-sectionDescription').first();
            const $generalUpdates = $section.find('.PatchNotesGeneralUpdate');

            let sectionBody = '';

            if ($desc.length > 0) {
                const descText = extractDescriptionBlock($, $desc);
                if (descText) {
                    sectionBody += `${descText}\n`;
                }
            }

            $generalUpdates.each((__, updateEl) => {
                const $update = $(updateEl);
                const updateTitle = $update.find('.PatchNotesGeneralUpdate-title').first().text().trim();
                const $updateDesc = $update.find('.PatchNotesGeneralUpdate-description').first();
                const updateBody = $updateDesc.length > 0 ? extractDescriptionBlock($, $updateDesc) : '';

                if (updateTitle) {
                    sectionBody += `> **${updateTitle}**\n`;
                }
                if (updateBody) {
                    sectionBody += `${updateBody}\n`;
                }
            });

            if (sectionTitle && sectionBody) {
                descriptionEmbed += `## ${sectionTitle}\n${sectionBody}\n`;
            } else if (sectionTitle) {
                descriptionEmbed += `## ${sectionTitle}\n\n`;
            } else if (sectionBody) {
                descriptionEmbed += `${sectionBody}\n`;
            }
        });
    }

    return {
        id: conv,
        rawDate,
        date: datePatch,
        title: patchTitle,
        patchUrl,
        description: descriptionEmbed.trim(),
        hasHeroUpdates
    };
};

// Dividir la descripción del parche en fragmentos aptos para embeds de Discord
const chunkPatchDescription = (descriptionEmbed, maxLength = MAX_DESCRIPTION_LENGTH) => {
    if (!descriptionEmbed || !descriptionEmbed.trim()) return [];

    const rawSections = descriptionEmbed
        .trim()
        .split(/\n(?=#{1,2} )/)
        .map(section => section.trim())
        .filter(Boolean);

    // Mantener encabezados sueltos (p.ej. "## Actualizaciones de héroes 5c5") pegados a su primera sección
    const sections = [];
    for (let i = 0; i < rawSections.length; i++) {
        const current = rawSections[i];
        const isStandaloneHeader = /^#{1,2} [^\n]+$/.test(current);

        if (isStandaloneHeader && i + 1 < rawSections.length) {
            rawSections[i + 1] = `${current}\n${rawSections[i + 1]}`;
        } else {
            sections.push(current);
        }
    }

    const finalChunks = [];
    for (const section of sections) {
        if (section.length <= maxLength) {
            finalChunks.push(section);
            continue;
        }

        // Intentar dividir por héroe (### ) antes de dividir por líneas
        const heroBlocks = section.split(/\n(?=### )/);
        let currentChunk = '';

        for (const block of heroBlocks) {
            if (block.length > maxLength) {
                if (currentChunk.trim()) {
                    finalChunks.push(currentChunk.trim());
                    currentChunk = '';
                }

                const lines = block.split('\n');
                for (const line of lines) {
                    if (currentChunk.length + line.length + 1 > maxLength) {
                        if (currentChunk.trim()) {
                            finalChunks.push(currentChunk.trim());
                            currentChunk = line;
                        } else {
                            finalChunks.push(line.slice(0, maxLength - 3) + '...');
                        }
                    } else {
                        currentChunk += (currentChunk ? '\n' : '') + line;
                    }
                }
            } else if (currentChunk.length + block.length + 1 > maxLength) {
                if (currentChunk.trim()) {
                    finalChunks.push(currentChunk.trim());
                }
                currentChunk = block;
            } else {
                currentChunk += (currentChunk ? '\n' : '') + block;
            }
        }

        if (currentChunk.trim()) {
            finalChunks.push(currentChunk.trim());
        }
    }

    const MIN_FRAGMENT_LENGTH = 20;
    if (
        finalChunks.length > 1 &&
        finalChunks[finalChunks.length - 1].length < MIN_FRAGMENT_LENGTH &&
        finalChunks[finalChunks.length - 2].length + finalChunks[finalChunks.length - 1].length + 1 <= maxLength
    ) {
        finalChunks[finalChunks.length - 2] += '\n' + finalChunks.pop();
    }

    return finalChunks;
};

// Enviar las notas de un parche como embeds efímeros en una interacción ya diferida
const sendPatchInteractionReply = async (interaction, result, lang = language) => {
    const defaultPatchUrl = `https://overwatch.blizzard.com/${lang}/news/patch-notes/live`;
    const chunks = chunkPatchDescription(result.description || '', MAX_DESCRIPTION_LENGTH);
    const row = buildPatchActionRow(result.patchUrl || defaultPatchUrl, lang);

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
                    icon_url: OVERWATCH_ICON_URL,
                    url: defaultPatchUrl
                };
                embed.url = result.patchUrl;
                embed.title = `📝 ${result.date || 'Notas del parche de Overwatch'}`;

                const payload = { embeds: [embed] };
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
                icon_url: OVERWATCH_ICON_URL,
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
            components: [row]
        });
    }
};

// Obtener un parche concreto a partir del valor "YYYY-MM:index" del menú desplegable
const getPatchBySelection = async (selectionValue, lang = language) => {
    const match = /^(\d{4})-(\d{2}):(\d+)$/.exec(selectionValue || '');
    if (!match) return null;

    const [, year, month, indexStr] = match;
    const patchhtml = await GetPatchData(lang, year, month);
    if (!patchhtml) return null;

    return parsePatchHtml(patchhtml, lang, Number(indexStr));
};

// Manejar interacciones de botón "Otros parches" y del menú desplegable de parches
const handleOverPatchInteraction = async (interaction) => {
    if (interaction.isButton() && interaction.customId === OTHER_PATCHES_BUTTON_ID) {
        await interaction.deferReply({ ephemeral: true });

        const patches = await listRecentPatches(language);
        if (!patches || patches.length === 0) {
            await interaction.editReply({
                content: 'No se encontraron notas del parche del mes actual ni del mes anterior.'
            });
            return true;
        }

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId(SELECT_PATCH_MENU_ID)
            .setPlaceholder('Selecciona un parche...')
            .addOptions(
                patches.map(patch =>
                    new StringSelectMenuOptionBuilder()
                        .setLabel(patch.label)
                        .setDescription(patch.description)
                        .setValue(patch.value)
                )
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.editReply({
            content: '📋 Selecciona las notas del parche que quieres consultar:',
            components: [row]
        });
        return true;
    }

    if (interaction.isStringSelectMenu() && interaction.customId === SELECT_PATCH_MENU_ID) {
        await interaction.deferReply({ ephemeral: true });

        const selectedValue = interaction.values?.[0];
        const result = await getPatchBySelection(selectedValue, language);

        if (!result) {
            await interaction.editReply({
                content: 'No se pudieron cargar las notas de ese parche. Inténtalo de nuevo en unos minutos.'
            });
            return true;
        }

        await sendPatchInteractionReply(interaction, result, language);
        return true;
    }

    return false;
};

const OverPatch = async (patchId = null) => {
    try {
        const patchhtml = await fetchLatestPatchHtml(language);
        if (!patchhtml) return null;

        return parsePatchHtml(patchhtml, language, patchId);
    } catch (error) {
        console.error('Error en OverPatch:', error);
        return null;
    }
};

const OverPatchCron = async (client) => {
    try {
        const channel = client.channels.cache.get(overwatch.patchchannel);
        if (!channel) return;

        const result = await OverPatch();
        if (!result || !result.description) return;

        const date = result.rawDate;
        const patchtime = new Date(date);
        const chunks = chunkPatchDescription(result.description, MAX_DESCRIPTION_LENGTH);

        if (chunks.length === 0) return;

        const row = buildPatchActionRow(result.patchUrl, language);

        const enviarChunks = async () => {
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
                        icon_url: OVERWATCH_ICON_URL,
                        url: `https://overwatch.blizzard.com/${language}/news/patch-notes/live`
                    };
                    embed.url = result.patchUrl;
                    embed.title = `📝 ${result.date}`;
                }

                if (index === chunks.length - 1) {
                    await channel.send({ embeds: [embed], components: [row] });
                } else {
                    await channel.send({ embeds: [embed] });
                }
            }
        };

        const patchData = await Patch.findOne({ where: { patch_date: date } });

        if (!patchData) {
            await Patch.create({ patch_date: date });
            await enviarChunks();
        } else if (patchtime > new Date(patchData.patch_date)) {
            await Patch.update({ patch_date: date }, { where: { patch_date: patchData.patch_date } });
            await enviarChunks();
        }
    } catch (error) {
        console.error('Error en OverPatchCron:', error);
    }
};

module.exports = {
    OverPatchCron,
    OverPatch,
    parsePatchHtml,
    chunkPatchDescription,
    listRecentPatches,
    getPatchBySelection,
    sendPatchInteractionReply,
    handleOverPatchInteraction,
    buildPatchActionRow,
    OTHER_PATCHES_BUTTON_ID,
    SELECT_PATCH_MENU_ID
};
