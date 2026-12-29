const { MessageFlags, SlashCommandBuilder } = require('discord.js');
const { OverShop, sendShopInteractionReply } = require('../lib/overwatch/overshop.js');
const { language } = require('../config.json');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tienda')
    .setDescription('Tienda de cosméticos de Overwatch'),
  async execute(interaction) {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const result = await OverShop();

      if (!result || !result.items) {
        return await interaction.editReply({
          content: 'Se produjo un error al cargar datos de la tienda.'
        });
      }

      await sendShopInteractionReply(interaction, result, language);
    } catch (err) {
      console.error('Error en el comando tienda:', err);

      const errorText = 'Se ha producido un error al procesar la tienda. Inténtalo de nuevo en unos minutos.';

      if (interaction.replied) {
        await interaction.followUp({ content: errorText, flags: MessageFlags.Ephemeral }).catch(() => {});
      } else if (interaction.deferred) {
        await interaction.editReply({ content: errorText }).catch(() => {});
      } else {
        await interaction.reply({ content: errorText, flags: MessageFlags.Ephemeral }).catch(() => {});
      }
    }
  },
};
