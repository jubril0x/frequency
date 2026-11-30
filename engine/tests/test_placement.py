from frequency.placement import (
    dominant_country,
    jitter,
    place_stations,
    station_centroid,
    to_country_counts,
)

BASE = {
    "name": "x",
    "country": "Nigeria",
    "countrycode": "NG",
    "language": "",
    "tags": "",
    "url_resolved": "",
    "favicon": "",
    "votes": 0,
    "bitrate": 0,
}


def test_jitter_matches_javascript_int32_hash():
    assert jitter("k", 7) == 0.03888
    assert jitter("k", 13) == 0.0612
    assert jitter("adamimogo", 13) == -0.057719999999999994
    assert jitter("0123456789abcdef", 7) == 0.00468


def test_places_missing_coordinates_near_the_same_state():
    placed = place_stations([
        {**BASE, "stationuuid": "a", "state": "Lagos", "geo_lat": 6.5, "geo_long": 3.4},
        {**BASE, "stationuuid": "b", "state": "Lagos State", "geo_lat": None, "geo_long": None},
        {**BASE, "stationuuid": "c", "state": "", "geo_lat": None, "geo_long": None},
    ])
    assert len(placed) == 3
    assert abs(placed[1]["geo_lat"] - 6.5) < 0.1
    assert placed[1]["approximate"] is True
    assert placed[0]["approximate"] is False


def test_places_a_station_near_the_country_centre_when_nothing_is_mapped():
    placed = place_stations([{
        "stationuuid": "k",
        "name": "x",
        "country": "Kenya",
        "countrycode": "KE",
        "language": "",
        "tags": "",
        "url_resolved": "",
        "favicon": "",
        "votes": 0,
        "bitrate": 0,
        "geo_lat": None,
        "geo_long": None,
    }])
    assert len(placed) == 1
    assert abs(placed[0]["geo_lat"] - 0.02) < 0.2
    assert placed[0]["geo_lat"] == -0.02 + jitter("k", 7) - 0.06


def test_keeps_stations_that_have_no_centre_to_borrow():
    placed = place_stations([{**BASE, "stationuuid": "z", "countrycode": "ZZ", "geo_lat": None, "geo_long": None}])
    assert placed[0]["geo_lat"] is None
    assert placed[0]["approximate"] is False


def test_zero_coordinates_stay_real():
    placed = place_stations([{**BASE, "stationuuid": "z", "geo_lat": 0, "geo_long": 0}])
    assert placed[0]["geo_lat"] == 0
    assert placed[0]["approximate"] is False


def test_country_counts_use_the_full_directory_total():
    nigeria, = (row for row in to_country_counts([{"name": "Nigeria", "iso_3166_1": "NG", "stationcount": 72}]))
    assert nigeria["count"] == 72


def test_country_counts_merge_lowercase_codes():
    counts = to_country_counts([
        {"name": "France", "iso_3166_1": "FR", "stationcount": 900},
        {"name": "France", "iso_3166_1": "fr", "stationcount": 3},
    ])
    assert len(counts) == 1
    assert counts[0]["count"] == 903


def test_dominant_country_and_centroid_ignore_missing_positions():
    base = {**BASE, "country": "", "countrycode": "", "geo_lat": None, "geo_long": None}
    matches = [
        {**base, "stationuuid": "a", "countrycode": "ng"},
        {**base, "stationuuid": "b", "countrycode": "NG"},
        {**base, "stationuuid": "c", "countrycode": "GH"},
    ]
    assert dominant_country(matches) == "NG"
    assert dominant_country([]) == ""
    centre = station_centroid([
        {**base, "stationuuid": "a", "countrycode": "NG", "geo_lat": 6.5, "geo_long": 3.4},
        {**base, "stationuuid": "b", "countrycode": "NG", "geo_lat": 9.5, "geo_long": 7.4},
        {**base, "stationuuid": "c", "countrycode": "NG", "geo_lat": None, "geo_long": None},
    ])
    assert centre == {"lat": 8, "lng": 5.4}
    assert station_centroid([{**base, "stationuuid": "c"}]) is None


def test_centroid_ignores_approximate_positions():
    centre = station_centroid([
        {**BASE, "stationuuid": "a", "geo_lat": 6, "geo_long": 4, "approximate": False},
        {**BASE, "stationuuid": "b", "geo_lat": 50, "geo_long": 50, "approximate": True},
    ])
    assert centre == {"lat": 6, "lng": 4}
