const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder
} = require('discord.js');
const { Shop } = require('../model');
const get = require('../https/get');
const { formatHeroes, getEmoji, resolveHeroName } = require("../../utils/emojis");

// Para Testing
// https://us.shop.battle.net/api/browsing/family/overwatch?platform=Web&locale=es-es
// https://us.shop.battle.net/api/itemshop/pages/blt2065e08d915d3ff8?userId=0&locale=es-ES&buttons=false
// https://us.shop.battle.net/api/itemshop/pages/blt01ee8af4f4da5e5f?userId=0&locale=es-ES&buttons=false
// https://us.shop.battle.net/api/card-collection?id=blt9f0779a1ce3674d7&id=blt0231c045135f4d1d&id=bltff44f3db7e349cb3&id=blt11708b9adcddb5e2&id=blt9463b6e951095627&locale=es-es
// https://us.shop.battle.net/api/card-collection?id=blt0826ddc54d51d3b5&id=blt9f0779a1ce3674d7&id=blt0231c045135f4d1d&id=bltff44f3db7e349cb3&id=blt11708b9adcddb5e2&id=blt9463b6e951095627&id=bltcfe154a190da0dc5&id=bltaed8c2dfebd418e2&id=blt6ba8925b6fb5d816&id=blt96e4f0ad614bec41&locale=es-es
// https://us.shop.battle.net/api/card-collection?id=blt0826ddc54d51d3b5&locale=es-es
// https://us.shop.battle.net/api/card-collection?id=bltaed8c2dfebd418e2&locale=es-es

// Config
const { overwatch, language } = require("../../config.json");

// Get Shop Data
const GetShopData = async (lang) => {
    // console.log(lang)
    const options = {
        hostname: 'eu.shop.battle.net',
        path: `/api/itemshop/pages/blt01ee8af4f4da5e5f?userId=0&locale=${lang}`, // &currency=EUR
        // path: `/api/itemshop/overwatch/pages/6a011f23-5874-4df5-a38f-1086f6c636f6?userId=0&locale=${lang}`,
        // Es posible que los headers no sean necesarios
        headers: {
            'Accept-Language': lang, // 'es-ES,es;'
            // 'Accept-Language': 'es-ES,es;q=0.9,en-US;q=0.8,en;q=0.7',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3' // Chrome/120.0.0.0
            // 'Cookie': 'XSRF-TOKEN=67ad84c2-c704-4f45-9bff-120acf4b8178' // ¡Activar si falla!
            // 'content-type': 'application/json',
            // 'x-xsrf-token': '67ad84c2-c704-4f45-9bff-120acf4b8178' // 'fd76b0eb-1578-4eb5-951e-a344213771e0', //511f7c4d-c644-4f9f-abaf-e23c33e9db63

            // 'cookie': 'XSRF-TOKEN=34c1fe83-ee20-4eed-b5a3-165a2f269fd3;', // 'XSRF-TOKEN=fd76b0eb-1578-4eb5-951e-a344213771e0;',
            // // 'cookie': 'loc=es-es; access_token=OWUzNThlYWItMzVjYS00N2YyLWI1OTktNTc1MDVmNTY3ODZj; XSRF-TOKEN=34c1fe83-ee20-4eed-b5a3-165a2f269fd3',
        }

        // Para pruebas
        // curl -i -X GET "https://eu.shop.battle.net/api/itemshop/overwatch/pages/6a011f23-5874-4df5-a38f-1086f6c636f6?userId=0&locale=es-es" -H "Accept-Language: es-ES,es;q=0.9,en-US;q=0.8,en;q=0.7"
        // curl -i -X GET "https://eu.shop.battle.net/api/itemshop/overwatch/pages/6a011f23-5874-4df5-a38f-1086f6c636f6?userId=0&locale=es-es" -H "Accept-Language: es-es"
        // curl -i -X GET "https://eu.shop.battle.net/api/itemshop/pages/blt01ee8af4f4da5e5f?userId=0&locale=es-ES" -H "Accept: application/json" -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

    }

    const json = await get(options);
    // console.log('✅Respuesta:', json)

    if (json.startsWith('{')) {
        return JSON.parse(json);
    }
    else {
        return null;
    }
}

// Get Card Data
const GetCardData = async (lang) => {
    const options = {
        hostname: 'eu.shop.battle.net',
        path: `/api/browsing/family/overwatch?platform=Web&locale=es-es`, // &currency=EUR
        // Es posible que los headers no sean necesarios
        headers: {
            'Accept-Language': lang,
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3',
            // 'Cookie': 'XSRF-TOKEN=67ad84c2-c704-4f45-9bff-120acf4b8178'

            // 'accept': "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
            // 'accept-language': "es",
            // 'cache-control': "max-age=0",
            // 'priority': "u=0, i",
            // 'sec-ch-ua': "\"Not:A-Brand\";v=\"99\", \"Google Chrome\";v=\"145\", \"Chromium\";v=\"145\"",
            // 'sec-ch-ua-mobile': "?0",
            // 'sec-ch-ua-platform': "\"Windows\"",
            // 'sec-fetch-dest': "document",
            // 'sec-fetch-mode': "navigate",
            // 'sec-fetch-site': "none",
            // 'sec-fetch-user': "?1",
            // 'upgrade-insecure-requests': "1",
            // 'cookie': "XSRF-TOKEN=dc6d994d-4b51-4edc-b867-4f00fcf62fe1; autoLoginChecked=1; access_token=NjA1OWUzZTctYTU3ZS00YmRhLWEyMmUtNmZlZWJkNjg1OTk5; deviceTrackingId=d275d616-d067-4fdd-a6ff-5cf910d401b3; sessionTrackingId=ac234ee2-21d0-457e-93b8-0aad6f80f2b0; loc=es-es"
        }
    }

    const json = await get(options);
    // console.log('json GetCardData', json)
    // console.log(lang)

    if (json.startsWith('{')) {
        const shopData = JSON.parse(json);
        // console.log('shopData', shopData)

        if (!shopData.browsingCardGroups) return null;
        
        let cards = '';

        for (const i of shopData.browsingCardGroups) {
            if (i.type === 'CARD_COLLECTION') {
                for (const j of i.cardIds) {
                    cards += `${j ? `id=${j}&` : ""}`;
                    // console.log('cards', cards)
                }
            }
        }

        return `${cards}locale=${lang}`;
    }
    else {
        return null;
    }

  // Otra forma de hacerlo (Solo para testing)
  // if (json.startsWith('{')) {
  //   const shopData = JSON.parse(json);

  //   if (!shopData.browsingCardGroups) return null;

  //   // Usamos URLSearchParams para manejar los IDs de forma limpia
  //   const params = new URLSearchParams();

  //   for (const group of shopData.browsingCardGroups) {
  //     if (group.type === 'CARD_COLLECTION' && group.cardIds) {
  //       for (const id of group.cardIds) {
  //         if (id) params.append('id', id);
  //       }
  //     }
  //   }

  //   // Añadimos el locale al final
  //   params.set('locale', lang);

  //   const finalQuery = params.toString();
  //   console.log('Resultado final:', finalQuery);

  //   return finalQuery;
  // }

}

// Get Collection Data
const GetCollectionsData = async (lang) => {
    const params = `?${await GetCardData(lang)}`;
    // console.log('params', params)
    const options = {
        // protocol: 'https:',
        hostname: `us.shop.battle.net`, // hostname: `${lang.slice(lang.length - 2)}.shop.battle.net`,
        path: `/api/card-collection${params}`,
        // path: '/api/card-collection?id=bltaed8c2dfebd418e2&locale=es-es',
        // port: 443,
        // method: 'POST',
        headers: {
            'accept-language': lang,
            'content-type': 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3', // Si hay User-Agent no hace falta la cookie y x-xsrf-token
            'Cookie': 'XSRF-TOKEN=67ad84c2-c704-4f45-9bff-120acf4b8178',
            'x-xsrf-token': '67ad84c2-c704-4f45-9bff-120acf4b8178' //'34c1fe83-ee20-4eed-b5a3-165a2f269fd3', //'fd76b0eb-1578-4eb5-951e-a344213771e0', //511f7c4d-c644-4f9f-abaf-e23c33e9db63
            // 'content-length': params.length,
            // 'cookie': 'loc=es-es; access_token=OWUzNThlYWItMzVjYS00N2YyLWI1OTktNTc1MDVmNTY3ODZj; XSRF-TOKEN=34c1fe83-ee20-4eed-b5a3-165a2f269fd3',
        }
    }
    // console.log(`${lang.slice(lang.length - 2)}`) // us, es
    // console.log(lang) // en-us, es-es

    const json = await get(options);
    // console.log('⭐json GetCollectionsData', json)
    if (json.startsWith('[{')) {
        return JSON.parse(json);
    }
    else {
        return null;
    }
}

const GENERIC_HERO_LABELS = /^(todos los h[eé]roes|all heroes)$/i;

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Extrae el héroe desde el campo description de la API (ej: "Legendaria | Aspectos | Mercy")
const extractHeroFromItem = (item) => {
  if (!item || typeof item.description !== 'string') return null;

  const parts = item.description
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    const candidate = parts[parts.length - 1];
    if (!GENERIC_HERO_LABELS.test(candidate)) {
      return resolveHeroName(candidate);
    }
    return null;
  }

  if (parts.length === 2 && getEmoji(parts[1])) {
    return resolveHeroName(parts[1]);
  }

  return null;
};

const OverShop = async () => {
  const result = await GetShopData(language);
  // console.log('✅result', result)
  const card = await GetCollectionsData(language);
  // console.log('card', card)
  // console.log(language) // en-us
  let seasonCard = "";
  let itemsData = "";

  if (!result || !result.mtxCollections || !result.mtxCollections.length) return;

  const exchangeRateGBPtoEUR = 1.13;

  // Función auxiliar para formatear el precio y la moneda
  function getFormattedPrice(item, isCard = false) {
    let rawPrice = item.price.raw;
    let currencyLabel = "";

    // 1. Regla especial: Pase de batalla a 0 -> 1000 monedas
    if (isCard && rawPrice === 0) {
      rawPrice = 1000;
    }

    // 2. Lógica de conversión y etiquetas
    if (item.price.currency === "GBP") {
      // Conversión GBP a EUR con terminación .99
      rawPrice = (Math.floor(rawPrice * exchangeRateGBPtoEUR) + 0.99).toFixed(2);
      currencyLabel = "EUR";
    } else if (item.price.currency === "USD") {
      currencyLabel = "EUR";
    } else if (item.price.currency === "EUR") {
      currencyLabel = "EUR";
    } else {
      // Si no es ninguna de las anteriores, asumimos que son monedas virtuales (XWC, etc.)
      currencyLabel = "<:moneda:1044000893726625823>";
    }

    return `**${rawPrice} ${currencyLabel}**`;
  }

  // Procesar itemsData
  for (const i of result.mtxCollections[0].items) {
    const cleanTitle = i.title.replace("Overwatch®: ", "").trim();
    const hero = extractHeroFromItem(i);
    const titleHasHero = hero && new RegExp(`\\b${escapeRegExp(hero)}\\b`, 'i').test(cleanTitle);
    const displayTitle = hero && !titleHasHero ? `${cleanTitle} (${hero})` : cleanTitle;
    itemsData += `* ${displayTitle} - ${getFormattedPrice(i)}\n`;
  }

  // Procesar seasonCard (Filtrado por slug)
  if (Array.isArray(card)) {
    for (const i of card) {
      if (i.slug.match(/(battle-pass)|(starter-pack)|(tier-skip)|(hero)|(ultimate)/g)) {
        const cleanTitle = i.title.replace("Overwatch®: ", "").trim();
        seasonCard += `* ${cleanTitle} - ${getFormattedPrice(i, true)}\n`;
        // console.log(seasonCard)
      }
    }
  }

  return {
    id: result.id,
    items: itemsData,
    season: seasonCard,
  }
}

// Límites seguros de Discord Components V2 (máx. oficial: 4000 caracteres totales y 40 componentes por mensaje)
const MAX_V2_TEXT_LENGTH = 3800;
const MAX_SECTION_TEXT_LENGTH = 3400;
const MAX_V2_COMPONENTS = 35;

const SHOP_ACCENT_COLOR = 0xfb923c;
const EMOJI_OVERWATCH = '<:overwatch:735558639603155027>';
const EMOJI_DECISION = '<:decision:973254562154709112>';
const EMOJI_AFIRMATIVO = '<:afirmativo:991399660990255125>';

const getShopUrl = (lang = language) => `https://eu.shop.battle.net/${lang}/family/overwatch`;

const buildShopActionRow = (shopUrl = getShopUrl(language)) => {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel('Ir a la tienda de Overwatch')
      .setStyle(ButtonStyle.Link)
      .setURL(shopUrl)
  );
};

// Dividir texto en bloques por líneas sin superar maxLength
const splitShopLines = (text, maxLength = MAX_SECTION_TEXT_LENGTH) => {
  const trimmed = (text || '').trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLength) return [trimmed];

  const lines = trimmed.split('\n');
  const chunks = [];
  let currentChunk = '';

  for (const line of lines) {
    if (line.length > maxLength) {
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = '';
      }
      chunks.push(`${line.slice(0, maxLength - 3)}...`);
      continue;
    }

    const nextChunk = currentChunk ? `${currentChunk}\n${line}` : line;
    if (nextChunk.length > maxLength) {
      if (currentChunk) chunks.push(currentChunk);
      currentChunk = line;
    } else {
      currentChunk = nextChunk;
    }
  }

  if (currentChunk) chunks.push(currentChunk);
  return chunks;
};

// Construir las secciones de texto de la tienda respetando MAX_SECTION_TEXT_LENGTH
const buildShopSections = (result) => {
  const sections = [];

  const addLabeledSections = (title, rawText) => {
    const formatted = formatHeroes(rawText).trim();
    if (!formatted || formatted === 'N/A') return;

    const firstHeading = `### ${title}`;
    const contHeading = `### ${title} (continuación)`;
    const maxBodyLength = Math.max(100, MAX_SECTION_TEXT_LENGTH - contHeading.length - 1);
    const chunks = splitShopLines(formatted, maxBodyLength);

    chunks.forEach((chunk, index) => {
      const heading = index === 0 ? firstHeading : contHeading;
      sections.push(`${heading}\n${chunk}`);
    });
  };

  if (result.items && result.items.trim()) {
    addLabeledSections(`${EMOJI_DECISION} Destacado`, result.items);
  } else {
    sections.push(`### ${EMOJI_DECISION} Destacado\nNo hay artículos disponibles.`);
  }

  if (result.season && result.season.trim()) {
    addLabeledSections(`${EMOJI_AFIRMATIVO} Paquete de temporada`, result.season);
  }

  return sections;
};

// Construir contenedores de Components V2 (ContainerBuilder + TextDisplay + Separator + ActionRow)
const buildShopV2Containers = (result, lang = language) => {
  const shopUrl = getShopUrl(lang);
  const headerText = `${EMOJI_OVERWATCH} **Overwatch**\n### 🛒 [Información de la tienda de Overwatch](${shopUrl})`;
  const sections = buildShopSections(result);

  // Agrupar secciones respetando los límites de V2 (caracteres totales y máximo de componentes)
  const groups = [];
  let currentGroup = [];
  let currentChars = headerText.length;
  // Base del primer mensaje: Container(1) + Header TextDisplay(1) + Separator(1) + Footer(Separator+ActionRow+Button = 3) = 6
  let currentComponentCount = 6;

  for (const section of sections) {
    const addedComponents = currentGroup.length === 0 ? 1 : 2; // TextDisplay + Separator previo
    const exceedsChars = currentGroup.length > 0 && (currentChars + section.length > MAX_V2_TEXT_LENGTH);
    const exceedsComponents = currentGroup.length > 0 && (currentComponentCount + addedComponents > MAX_V2_COMPONENTS);

    if (exceedsChars || exceedsComponents) {
      groups.push(currentGroup);
      currentGroup = [section];
      currentChars = section.length;
      // Mensajes siguientes sin cabecera: Container(1) + Footer(3) + primer TextDisplay(1) = 5
      currentComponentCount = 5;
    } else {
      currentGroup.push(section);
      currentChars += section.length;
      currentComponentCount += addedComponents;
    }
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups.map((groupSections, groupIndex) => {
    const isFirst = groupIndex === 0;
    const isLast = groupIndex === groups.length - 1;

    const container = new ContainerBuilder().setAccentColor(SHOP_ACCENT_COLOR);

    if (isFirst) {
      container
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(headerText)
        )
        .addSeparatorComponents(
          new SeparatorBuilder()
            .setDivider(true)
            .setSpacing(SeparatorSpacingSize.Small)
        );
    }

    groupSections.forEach((sectionText, sectionIdx) => {
      if (sectionIdx > 0) {
        container.addSeparatorComponents(
          new SeparatorBuilder()
            .setDivider(true)
            .setSpacing(SeparatorSpacingSize.Small)
        );
      }

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(sectionText)
      );
    });

    if (isLast) {
      container
        .addSeparatorComponents(
          new SeparatorBuilder()
            .setDivider(true)
            .setSpacing(SeparatorSpacingSize.Small)
        )
        .addActionRowComponents(buildShopActionRow(shopUrl));
    }

    return container;
  });
};

// Enviar la tienda como respuesta efímera con Components V2 en una interacción ya diferida
const sendShopInteractionReply = async (interaction, result, lang = language) => {
  const containers = buildShopV2Containers(result, lang);

  for (let index = 0; index < containers.length; index++) {
    const container = containers[index];

    if (index === 0) {
      await interaction.editReply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
    } else {
      await interaction.followUp({
        components: [container],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
    }
  }
};

// Preparar payload de edición: si el mensaje existente era un embed antiguo, limpiar content y embeds al pasar a V2
const buildShopEditPayload = (existingMessage, container) => {
  const isAlreadyV2 = Boolean(existingMessage?.flags?.has?.(MessageFlags.IsComponentsV2));

  if (isAlreadyV2) {
    return {
      components: [container],
      flags: MessageFlags.IsComponentsV2
    };
  }

  return {
    content: null,
    embeds: [],
    components: [container],
    flags: MessageFlags.IsComponentsV2
  };
};

const OverShopCron = async (client) => {
  try {
    // 1. Verificar si el canal existe
    const channel = client.channels.cache.get(overwatch.shopchannel);
    if (!channel) return console.error("Canal de tienda no encontrado.");

    const result = await OverShop();
    if (!result) return;

    const containers = buildShopV2Containers(result, language);
    if (containers.length === 0) return;

    const sendContainers = async () => {
      let firstMessage = null;
      for (const container of containers) {
        const sent = await channel.send({
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
        if (!firstMessage) firstMessage = sent;
      }
      return firstMessage;
    };

    // Obtener ID de tienda de DB
    const shopData = await Shop.findOne({ where: { id: 1 }});

    // Cuando no está en la base de datos
    if (!shopData) {
      const sentMessage = await sendContainers();
      if (!sentMessage) return;

      await Shop.create({
        shop_id: result.id,
        shop_items: result.items.length,
        message_id: sentMessage.id,
      });
    }
    // En la base de datos
    else {
      // Si el ID del resultado es diferente.
      if (shopData.shop_id !== result.id) {
        const sentMessage = await sendContainers();
        if (!sentMessage) return;

        await Shop.update(
          {
            shop_id: result.id,
            shop_items: result.items.length,
            message_id: sentMessage.id
          }, { where: { shop_id: shopData.shop_id }}
        );
      }

      // o si la longitud de los objetos es diferente.
      else if (shopData.shop_items !== result.items.length) {
        if (!shopData.message_id) {
          console.error("¡Error de edición! No hay message_id guardado en la base de datos.");
          return;
        }

        let editMessage = null;
        try {
          const existingMsg = await channel.messages.fetch(shopData.message_id);
          const editPayload = buildShopEditPayload(existingMsg, containers[0]);
          editMessage = await existingMsg.edit(editPayload);

          // Si hubiera contenedores adicionales, enviarlos a continuación
          for (let i = 1; i < containers.length; i++) {
            await channel.send({
              components: [containers[i]],
              flags: MessageFlags.IsComponentsV2
            });
          }
        } catch (err) {
          console.error("Error al editar el mensaje de la tienda:", err);
        }

        if (editMessage) {
          await Shop.update(
            {
              shop_id: result.id,
              shop_items: result.items.length,
              message_id: editMessage.id
            }, { where: { shop_id: shopData.shop_id }}
          );
        }
      }
    }

    return;
  } catch (error) {
      console.error("Error en OverShopCron:", error);
  }
}

module.exports = {
  GetShopData,
  GetCollectionsData,
  OverShop,
  OverShopCron,
  buildShopV2Containers,
  buildShopActionRow,
  buildShopEditPayload,
  sendShopInteractionReply
};
