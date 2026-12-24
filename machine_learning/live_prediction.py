
import json
import pandas as pd

from machine_learning.weather_service import (
    get_weather_data,
    prepare_weather_data
)

from machine_learning.predict_risk import predict_risk


# Convert recent weather into model input features
def prepare_model_inputs(recent_weather):

    recent_weather = recent_weather.sort_index()

    # Check for consecutive daily records
    expected_dates = pd.date_range(
        end=recent_weather.index[-1],
        periods=15,
        freq="D"
    )

    if not recent_weather.index.equals(expected_dates):
        raise ValueError("Recent weather dates are incomplete")

    # Latest completed day
    latest = recent_weather.iloc[-1]
    reference_date = recent_weather.index[-1]

    # Historical rainfall values
    rainfall = recent_weather["precipitation_sum"]

    # Approximate wind speed at 2 metres
    wind_speed_2m = latest["wind_speed_10m"] * 0.75

    # Prepare the eight model features
    weather_input = {
        "Temperature_C": float(
            latest["temperature_2m"]
        ),

        "Humidity_pct": float(
            latest["relative_humidity_2m"]
        ),

        "Wind_Speed_ms": float(wind_speed_2m),

        "Rainfall_3day": float(
            rainfall.tail(3).mean()
        ),

        "Rainfall_7day": float(
            rainfall.tail(7).mean()
        ),

        "Rainfall_14day": float(
            rainfall.tail(14).mean()
        ),

        "Month": int(reference_date.month),

        "Is_Monsoon": int(
            reference_date.month in [11, 12, 1]
        )
    }

    return weather_input


# Generate prediction from updated weather data
def get_live_prediction():

    # 1. Retrieve weather data
    data = get_weather_data()

    recent_weather, forecast = prepare_weather_data(data)

    # 2. Prepare model inputs
    weather_input = prepare_model_inputs(recent_weather)

    # 3. Generate experimental prediction
    prediction = predict_risk(weather_input)

    # 4. Prepare prediction dates
    reference_date = recent_weather.index[-1]

    start_date = reference_date + pd.Timedelta(days=1)
    end_date = reference_date + pd.Timedelta(days=7)

    # Check that forecast dates match prediction period
    expected_forecast_dates = pd.date_range(
        start=start_date,
        periods=7,
        freq="D"
    )

    if not forecast.index.equals(expected_forecast_dates):
        raise ValueError("Forecast dates do not match prediction period")

    # 5. Prepare seven-day rainfall forecast
    rainfall_forecast = []

    for date, row in forecast.iterrows():

        rainfall_forecast.append({
            "date": date.strftime("%Y-%m-%d"),
            "rainfall_mm": round(
                float(row["precipitation_sum"]), 2
            )
        })

    # 6. Combine all results
    result = {
        **prediction,

        "reference_date": reference_date.strftime(
            "%Y-%m-%d"
        ),

        "prediction_start": start_date.strftime(
            "%Y-%m-%d"
        ),

        "prediction_end": end_date.strftime(
            "%Y-%m-%d"
        ),

        # Use the actual weather provider
        "weather_source": data.get(
            "weather_source", "Unknown"
        ),

        "weather_inputs": weather_input,

        "rainfall_forecast": rainfall_forecast,

        "wind_speed_estimated": True,

        "disclaimer": (
            "Experimental rainfall-based risk estimate. "
            "Weather source differs from training data. "
            "Wind speed at 2 metres is approximated. "
            "Not an official flood warning."
        )
    }

    return result


# Test the complete prediction process
if __name__ == "__main__":

    print("=== KUCHING LIVE FLOOD RISK PREDICTION ===")

    print("\nRetrieving updated weather data...")

    result = get_live_prediction()

    print("\n=== PREDICTION RESULT ===")

    print(json.dumps(result, indent=4))

    print("\nLive prediction completed successfully!")
