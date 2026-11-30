import asyncio

import httpx

from frequency.directory import RadioDirectory, station_params


def test_station_params_keep_offline_stations_and_page():
    params = station_params({})
    assert params["limit"] == "150"
    assert params["hidebroken"] == "false"
    assert station_params({}, 150, 150)["offset"] == "150"
    assert "name" not in station_params({"name": ""})
    assert station_params({"name": "Wazobia"})["name"] == "Wazobia"
    assert station_params({"order": "lastchangetime"})["order"] == "lastchangetime"


def test_directory_keeps_http_streams_and_fails_over():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host.startswith("de1"):
            return httpx.Response(503)
        assert request.url.params["hidebroken"] == "false"
        assert request.headers["user-agent"].startswith("Frequency/")
        return httpx.Response(200, json=[
            {"stationuuid": "cool", "name": "Cool FM", "url_resolved": "https://example.com/cool"},
            {"stationuuid": "adamimogo", "name": "Adamimogo FM", "url_resolved": "http://example.com/adamimogo"},
        ])

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler), headers={"User-Agent": "Frequency/0.1"}) as client:
            directory = RadioDirectory(client=client)
            return await directory.fetch_page({"country": "Nigeria"})

    stations = asyncio.run(run())
    assert [station["url_resolved"] for station in stations] == [
        "https://example.com/cool",
        "http://example.com/adamimogo",
    ]


def test_directory_pages_until_the_catalogue_is_exhausted():
    def handler(request: httpx.Request) -> httpx.Response:
        offset = int(request.url.params["offset"])
        if offset == 0:
            return httpx.Response(200, json=[{"stationuuid": str(index)} for index in range(1000)])
        assert offset == 1000
        return httpx.Response(200, json=[{"stationuuid": "last"}])

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            directory = RadioDirectory(client=client, hosts=["https://de1.api.radio-browser.info"])
            return await directory.fetch_all({"country": "Nigeria"})

    assert len(asyncio.run(run())) == 1001
