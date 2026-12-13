"""Config flow for ATM Pensiline."""

from __future__ import annotations

import voluptuous as vol

from homeassistant import config_entries

from . import DOMAIN


class AtmPensilineConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Set up ATM Pensiline from the Home Assistant UI."""

    VERSION = 1

    async def async_step_user(self, user_input: dict | None = None):
        """Add the integration; no credentials or options are required."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        if user_input is not None:
            return self.async_create_entry(title="ATM Pensiline", data={})

        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema({}),
        )
