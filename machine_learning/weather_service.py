import json
import pandas as pd

from urllib.request import urlopen
from urllib.parse import urlencode
from datetime import datetime, timezone, timedelta

# Kuching, Sarawak coordinates
LATITUDE = 1.5533
LONGITUDE = 110.3592

API_URL = "https://api.open-meteo.com/v1/forecast"


# Retrieve weather data
def get_weather_data():

    params = {
        "latitude": LATITUDE,
        "longitude": LONGITUDE,
        "hourly": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "wind_speed_10m"
        ),
        "daily": "precipitation_sum",
        "temperature_unit": "celsius",
        "wind_speed_unit": "ms",
        "precipitation_unit": "mm",
        "timezone": "Asia/Kuching",
        "past_days": 15,
        "forecast_days": 7
    }

    url = API_URL + "?" + urlencode(params)

    with urlopen(url, timeout=30) as response:
        data = json.load(response)

    return data


# Prepare weather data
def prepare_weather_data(data):

    # Convert hourly weather data
    hourly = pd.DataFrame(data["hourly"])

    hourly["date"] = pd.to_datetime(
        hourly["time"]
    ).dt.normalize()

    # Calculate daily averages
    daily_weather = hourly.groupby("date")[
        [
            "temperature_2m",
            "relative_humidity_2m",
            "wind_speed_10m"
        ]
    ].mean()

    # Prepare daily rainfall data
    daily_rainfall = pd.DataFrame(data["daily"])

    daily_rainfall["date"] = pd.to_datetime(
        daily_rainfall["time"]
    )

    daily_rainfall = daily_rainfall.set_index("date")

    # Combine daily weather and rainfall
    combined = daily_weather.join(
        daily_rainfall[["precipitation_sum"]]
    )

    # Get today's date in Malaysia
    malaysia_timezone = timezone(timedelta(hours=8))

    today = pd.Timestamp(
        datetime.now(malaysia_timezone).date()
    )

    # Separate recent weather and forecast
    recent_weather = combined[
        combined.index < today
    ].tail(15)

    forecast = daily_rainfall[
        daily_rainfall.index >= today
    ].head(7)

    # Check data completeness
    if len(recent_weather) != 15:
        raise ValueError("Insufficient recent weather data")

    if recent_weather.isnull().any().any():
        raise ValueError("Recent weather data is incomplete")

    if len(forecast) != 7:
        raise ValueError("Incomplete seven-day forecast")

    if forecast["precipitation_sum"].isnull().any():
        raise ValueError("Missing rainfall forecast values")

    return recent_weather, forecast


# Test the weather service
if __name__ == "__main__":

    print("=== KUCHING WEATHER SERVICE ===")

    print("\nRetrieving weather data...")

    data = get_weather_data()

    recent_weather, forecast = prepare_weather_data(data)

    print("\n=== RECENT 15-DAY WEATHER DATA ===")
    print(recent_weather.round(2).to_string())

    print("\n=== LATEST COMPLETED DAY ===")
    print(recent_weather.iloc[-1].round(2))

    print("\n=== 7-DAY RAINFALL FORECAST ===")
    print(
        forecast[["precipitation_sum"]]
        .round(2)
        .to_string()
    )

    print("\nWeather data retrieved successfully!")
    print("Data source: Open-Meteo")