import { useEffect, useMemo, useState } from "react";
import "./App.css";

const WEATHER_CODES = {
  0: { text: "Clear Sky", icon: "☀️", type: "clear" },
  1: { text: "Mainly Clear", icon: "🌤️", type: "clear" },
  2: { text: "Partly Cloudy", icon: "⛅", type: "cloudy" },
  3: { text: "Overcast", icon: "☁️", type: "cloudy" },

  45: { text: "Foggy", icon: "🌫️", type: "fog" },
  48: { text: "Rime Fog", icon: "🌫️", type: "fog" },

  51: { text: "Light Drizzle", icon: "🌦️", type: "rain" },
  53: { text: "Drizzle", icon: "🌦️", type: "rain" },
  55: { text: "Heavy Drizzle", icon: "🌧️", type: "rain" },

  61: { text: "Light Rain", icon: "🌦️", type: "rain" },
  63: { text: "Rain", icon: "🌧️", type: "rain" },
  65: { text: "Heavy Rain", icon: "🌧️", type: "rain" },

  71: { text: "Light Snow", icon: "🌨️", type: "snow" },
  73: { text: "Snow", icon: "❄️", type: "snow" },
  75: { text: "Heavy Snow", icon: "❄️", type: "snow" },

  80: { text: "Rain Showers", icon: "🌦️", type: "rain" },
  81: { text: "Rain Showers", icon: "🌧️", type: "rain" },
  82: { text: "Heavy Showers", icon: "⛈️", type: "storm" },

  95: { text: "Thunderstorm", icon: "⛈️", type: "storm" },
  96: { text: "Thunderstorm", icon: "⛈️", type: "storm" },
  99: { text: "Heavy Thunderstorm", icon: "⛈️", type: "storm" },
};

const TIME_BLOCKS = [
  { label: "00–04", start: 0, end: 4 },
  { label: "04–08", start: 4, end: 8 },
  { label: "08–12", start: 8, end: 12 },
  { label: "12–16", start: 12, end: 16 },
  { label: "16–20", start: 16, end: 20 },
  { label: "20–24", start: 20, end: 24 },
];

function getWeather(code) {
  return (
    WEATHER_CODES[code] || {
      text: "Unknown",
      icon: "🌡️",
      type: "clear",
    }
  );
}

function formatHour(dateString) {
  const date = new Date(dateString);

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDay(dateString) {
  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function getDayName(dateString) {
  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString([], {
    weekday: "short",
  });
}

function average(values) {
  const valid = values.filter(
    (value) => value !== undefined && value !== null
  );

  if (!valid.length) return 0;

  return Math.round(
    valid.reduce((sum, value) => sum + value, 0) / valid.length
  );
}

function App() {
  const [city, setCity] = useState("Chennai");
  const [search, setSearch] = useState("Chennai");

  const [weather, setWeather] = useState(null);
  const [location, setLocation] = useState(null);

  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedBlock, setSelectedBlock] = useState(null);

  const [activeView, setActiveView] = useState("hourly");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchWeather(cityName) {
    if (!cityName.trim()) return;

    try {
      setLoading(true);
      setError("");

      // Find city coordinates
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityName
        )}&count=1&language=en&format=json`
      );

      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        throw new Error("Location not found");
      }

      const place = geoData.results[0];

      setLocation(place);

      // Fetch weather
      const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,rain,weather_code,cloud_cover,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,precipitation_sum,rain_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=7`
      );

      const weatherData = await weatherResponse.json();

      setWeather(weatherData);

      setSelectedDay(weatherData.daily.time[0]);
      setSelectedBlock(null);
    } catch (err) {
      setError("Unable to find weather for this location.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather("Chennai");
  }, []);

  const currentWeather = weather
    ? getWeather(weather.current.weather_code)
    : null;

  const selectedDayIndex = useMemo(() => {
    if (!weather || !selectedDay) return 0;

    return weather.daily.time.indexOf(selectedDay);
  }, [weather, selectedDay]);

  const selectedDayHourly = useMemo(() => {
    if (!weather || !selectedDay) return [];

    return weather.hourly.time
      .map((time, index) => ({
        time,
        temperature: weather.hourly.temperature_2m[index],
        humidity: weather.hourly.relative_humidity_2m[index],
        rainProbability:
          weather.hourly.precipitation_probability[index],
        precipitation: weather.hourly.precipitation[index],
        wind: weather.hourly.wind_speed_10m[index],
        code: weather.hourly.weather_code[index],
      }))
      .filter((item) => item.time.startsWith(selectedDay));
  }, [weather, selectedDay]);

  const selectedBlockData = useMemo(() => {
    if (!selectedBlock) return null;

    const block = TIME_BLOCKS.find(
      (item) => item.label === selectedBlock
    );

    if (!block) return null;

    const data = selectedDayHourly.filter((item) => {
      const hour = new Date(item.time).getHours();

      return hour >= block.start && hour < block.end;
    });

    if (!data.length) return null;

    return {
      temperature: average(data.map((item) => item.temperature)),
      humidity: average(data.map((item) => item.humidity)),
      rainProbability: average(
        data.map((item) => item.rainProbability)
      ),
      precipitation: data.reduce(
        (sum, item) => sum + (item.precipitation || 0),
        0
      ),
      wind: average(data.map((item) => item.wind)),
      weather: getWeather(data[0].code),
      hours: data,
    };
  }, [selectedBlock, selectedDayHourly]);

  function handleSearch(e) {
    e.preventDefault();

    if (!search.trim()) return;

    setCity(search);
    fetchWeather(search);
  }

  if (loading && !weather) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <h2>Loading weather...</h2>
      </div>
    );
  }

  return (
    <main className={`weather-app ${currentWeather?.type || "clear"}`}>
      <div className="background-overlay"></div>

      <div className="app-container">
        {/* HEADER */}

        <header className="top-header">
          <div>
            <p className="small-label">WEATHER NOW</p>

            <h1>
              {location?.name || city}
            </h1>

            <p className="location-text">
              {location?.admin1
                ? `${location.admin1}, ${location.country}`
                : location?.country || ""}
            </p>
          </div>

          <div className="current-icon">
            {currentWeather?.icon}
          </div>
        </header>

        {/* CURRENT WEATHER */}

        {weather && (
          <section className="current-weather">
            <div className="current-temperature">
              {Math.round(weather.current.temperature_2m)}
              <span>°C</span>
            </div>

            <div className="current-description">
              <h2>{currentWeather?.text}</h2>

              <p>
                Feels like{" "}
                {Math.round(weather.current.apparent_temperature)}°C
              </p>
            </div>
          </section>
        )}

        {/* WEATHER STATS */}

        {weather && (
          <section className="stats-grid">
            <div className="stat-card">
              <span>💧</span>
              <div>
                <small>Humidity</small>
                <strong>
                  {weather.current.relative_humidity_2m}%
                </strong>
              </div>
            </div>

            <div className="stat-card">
              <span>💨</span>
              <div>
                <small>Wind</small>
                <strong>
                  {Math.round(weather.current.wind_speed_10m)} km/h
                </strong>
              </div>
            </div>

            <div className="stat-card">
              <span>☁️</span>
              <div>
                <small>Clouds</small>
                <strong>
                  {weather.current.cloud_cover}%
                </strong>
              </div>
            </div>

            <div className="stat-card">
              <span>🌧️</span>
              <div>
                <small>Rain</small>
                <strong>
                  {weather.current.rain} mm
                </strong>
              </div>
            </div>
          </section>
        )}

        {/* VIEW SELECTOR */}

        <section className="view-tabs">
          <button
            className={activeView === "hourly" ? "active" : ""}
            onClick={() => setActiveView("hourly")}
          >
            Hourly
          </button>

          <button
            className={activeView === "daily" ? "active" : ""}
            onClick={() => setActiveView("daily")}
          >
            Day Wise
          </button>

          <button
            className={activeView === "weekly" ? "active" : ""}
            onClick={() => setActiveView("weekly")}
          >
            Weekly
          </button>
        </section>

        {/* DAY SELECTOR */}

        {weather && (
          <section className="day-selector">
            {weather.daily.time.map((date) => (
              <button
                key={date}
                className={
                  selectedDay === date ? "selected-day" : ""
                }
                onClick={() => {
                  setSelectedDay(date);
                  setSelectedBlock(null);
                  setActiveView("hourly");
                }}
              >
                <span>{getDayName(date)}</span>

                <small>
                  {Math.round(
                    weather.daily.temperature_2m_max[
                      weather.daily.time.indexOf(date)
                    ]
                  )}
                  °
                </small>
              </button>
            ))}
          </section>
        )}

        {/* HOURLY VIEW */}

        {activeView === "hourly" && weather && (
          <section className="weather-section">
            <div className="section-title">
              <div>
                <h2>
                  {formatDay(selectedDay)}
                </h2>

                <p>Hourly forecast</p>
              </div>

              <span>24 HOURS</span>
            </div>

            <div className="hourly-scroll">
              {selectedDayHourly.map((item) => {
                const info = getWeather(item.code);

                return (
                  <div className="hour-card" key={item.time}>
                    <p>{formatHour(item.time)}</p>

                    <div className="hour-icon">
                      {info.icon}
                    </div>

                    <h3>
                      {Math.round(item.temperature)}°
                    </h3>

                    <span>{item.rainProbability}% 💧</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* DAY WISE VIEW */}

        {activeView === "daily" && weather && (
          <section className="weather-section">
            <div className="section-title">
              <div>
                <h2>Day Wise Forecast</h2>
                <p>Select a day to inspect its hours</p>
              </div>
            </div>

            <div className="daily-detail">
              <div className="large-weather-icon">
                {
                  getWeather(
                    weather.daily.weather_code[selectedDayIndex]
                  ).icon
                }
              </div>

              <div>
                <h2>{formatDay(selectedDay)}</h2>

                <p>
                  {
                    getWeather(
                      weather.daily.weather_code[selectedDayIndex]
                    ).text
                  }
                </p>
              </div>

              <div className="daily-temperature">
                <strong>
                  {Math.round(
                    weather.daily.temperature_2m_max[
                      selectedDayIndex
                    ]
                  )}
                  °
                </strong>

                <span>
                  {Math.round(
                    weather.daily.temperature_2m_min[
                      selectedDayIndex
                    ]
                  )}
                  ° min
                </span>
              </div>
            </div>

            {/* TIME BLOCKS */}

            <h3 className="block-heading">
              Time Period Report
            </h3>

            <div className="time-block-grid">
              {TIME_BLOCKS.map((block) => (
                <button
                  key={block.label}
                  className={
                    selectedBlock === block.label
                      ? "time-block active-block"
                      : "time-block"
                  }
                  onClick={() =>
                    setSelectedBlock(block.label)
                  }
                >
                  <span>🕐</span>
                  <strong>{block.label}</strong>
                  <small>hours</small>
                </button>
              ))}
            </div>

            {/* SELECTED BLOCK */}

            {selectedBlockData && (
              <div className="block-report">
                <div className="report-header">
                  <div>
                    <p>WEATHER REPORT</p>
                    <h2>{selectedBlock}</h2>
                  </div>

                  <div className="report-icon">
                    {selectedBlockData.weather.icon}
                  </div>
                </div>

                <h3>
                  {selectedBlockData.weather.text}
                </h3>

                <div className="report-grid">
                  <div>
                    <small>Temperature</small>
                    <strong>
                      {selectedBlockData.temperature}°C
                    </strong>
                  </div>

                  <div>
                    <small>Humidity</small>
                    <strong>
                      {selectedBlockData.humidity}%
                    </strong>
                  </div>

                  <div>
                    <small>Rain Chance</small>
                    <strong>
                      {selectedBlockData.rainProbability}%
                    </strong>
                  </div>

                  <div>
                    <small>Rainfall</small>
                    <strong>
                      {selectedBlockData.precipitation.toFixed(1)} mm
                    </strong>
                  </div>

                  <div>
                    <small>Wind</small>
                    <strong>
                      {selectedBlockData.wind} km/h
                    </strong>
                  </div>
                </div>

                <div className="mini-hours">
                  {selectedBlockData.hours.map((hour) => (
                    <div key={hour.time}>
                      <span>{formatHour(hour.time)}</span>
                      <strong>
                        {Math.round(hour.temperature)}°
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* WEEKLY VIEW */}

        {activeView === "weekly" && weather && (
          <section className="weather-section">
            <div className="section-title">
              <div>
                <h2>7 Day Forecast</h2>
                <p>Weekly weather outlook</p>
              </div>
            </div>

            <div className="weekly-list">
              {weather.daily.time.map((date, index) => {
                const info = getWeather(
                  weather.daily.weather_code[index]
                );

                return (
                  <button
                    className="week-card"
                    key={date}
                    onClick={() => {
                      setSelectedDay(date);
                      setActiveView("daily");
                      setSelectedBlock(null);
                    }}
                  >
                    <div className="week-day">
                      <strong>
                        {index === 0
                          ? "Today"
                          : getDayName(date)}
                      </strong>

                      <small>
                        {formatDay(date)}
                      </small>
                    </div>

                    <div className="week-weather">
                      <span>{info.icon}</span>
                      <p>{info.text}</p>
                    </div>

                    <div className="week-temp">
                      <strong>
                        {Math.round(
                          weather.daily.temperature_2m_max[
                            index
                          ]
                        )}
                        °
                      </strong>

                      <span>
                        {Math.round(
                          weather.daily.temperature_2m_min[
                            index
                          ]
                        )}
                        °
                      </span>
                    </div>

                    <div className="week-rain">
                      💧{" "}
                      {
                        weather.daily
                          .precipitation_probability_max[index]
                      }
                      %
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* SEARCH AT BOTTOM */}

        <section className="bottom-search">
          <form onSubmit={handleSearch}>
            <span className="search-icon">🔍</span>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search city or location..."
            />

            <button type="submit">
              {loading ? "..." : "Search"}
            </button>
          </form>

          {error && <p className="error-message">{error}</p>}
        </section>

        <footer>
          Weather Dashboard • Powered by Open-Meteo
        </footer>
      </div>
    </main>
  );
}

export default App;