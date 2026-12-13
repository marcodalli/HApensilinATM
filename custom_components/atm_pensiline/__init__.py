"""Proxy locale per i dati delle fermate ATM."""

from __future__ import annotations

import asyncio
import re
from pathlib import Path

from aiohttp import ClientError, ClientTimeout
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.core import HomeAssistant

DOMAIN = "atm_pensiline"
ATM_API = "https://giromilano.atm.it/proxy.tpportal/api/tpPortal/geodata/pois"


class AtmPensilineStopView(HomeAssistantView):
    """Retrieve one ATM stop through Home Assistant's backend."""

    url = "/api/atm_pensiline/{stop_id}"
    name = "api:atm_pensiline:stop"
    requires_auth = True

    async def get(self, request, stop_id: str):
        if not re.fullmatch(r"\d{1,12}", stop_id):
            return self.json({"error": "ID fermata non valido"}, status_code=400)

        session = async_get_clientsession(request.app["hass"])
        try:
            async with session.get(
                f"{ATM_API}/{stop_id}?lang=it",
                headers={"Accept": "application/json"},
                timeout=ClientTimeout(total=12),
            ) as response:
                if response.status != 200:
                    return self.json(
                        {"error": f"ATM ha risposto con HTTP {response.status}"},
                        status_code=502,
                    )
                payload = await response.json(content_type=None)
                return self.json(payload)
        except (ClientError, asyncio.TimeoutError, ValueError) as err:
            return self.json({"error": f"Errore durante la richiesta ATM: {err}"}, status_code=502)


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Set up the integration."""
    return True


async def async_setup_entry(hass: HomeAssistant, entry) -> bool:
    """Register the authenticated proxy endpoint and card resource."""
    hass.http.register_view(AtmPensilineStopView)
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                "/atm_pensiline/atm-pensiline-card.js",
                str(Path(__file__).parent / "atm-pensiline-card.js"),
                False,
            )
        ]
    )
    return True
