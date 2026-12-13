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
                headers={
                    "Accept": (
                        "text/html,application/xhtml+xml,application/xml;q=0.9,"
                        "image/avif,image/webp,image/apng,*/*;q=0.8,"
                        "application/signed-exchange;v=b3;q=0.7"
                    ),
                    "Accept-Language": "it,it-IT;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
                    "Cache-Control": "max-age=0",
                    "Priority": "u=0, i",
                    "Sec-CH-UA": '"Chromium";v="158", "Not.A/Brand";v="24", "Microsoft Edge";v="158"',
                    "Sec-CH-UA-Mobile": "?0",
                    "Sec-CH-UA-Platform": '"Windows"',
                    "Sec-Fetch-Dest": "document",
                    "Sec-Fetch-Mode": "navigate",
                    "Sec-Fetch-Site": "none",
                    "Sec-Fetch-User": "?1",
                    "Upgrade-Insecure-Requests": "1",
                    "User-Agent": (
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                        "AppleWebKit/537.36 (KHTML, like Gecko) "
                        "Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0"
                    ),
                },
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
