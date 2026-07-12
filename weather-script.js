// Weather API Configuration
const API_KEY = 'a6d51d2af7aca7f91e13a4a63f9fc85f'; // Free API key (rate limited)
const API_BASE = 'https://api.openweathermap.org/data/2.5';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const errorMessage = document.getElementById('errorMessage');
const loading = document.getElementById('loading');
const currentWeather = document.getElementById('currentWeather');
const forecastSection = document.getElementById('forecastSection');
const forecastContainer = document.getElementById('forecastContainer');
const savedCitiesList = document.getElementById('savedCities');

// LocalStorage
const SAVED_CITIES_KEY = 'savedCities';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadSavedCities();
    searchBtn.addEventListener('click', handleSearch);
    locationBtn.addEventListener('click', handleLocationClick);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
});

// Handle Search
function handleSearch() {
    const city = searchInput.value.trim();
    if (city) {
        fetchWeatherByCity(city);
    } else {
        showError('Please enter a city name');
    }
}

// Handle Location Button
function handleLocationClick() {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                fetchWeatherByCoords(latitude, longitude);
            },
            (error) => {
                hideLoading();
                showError('Unable to access your location. Please enable location services.');
            }
        );
    } else {
        showError('Geolocation is not supported by your browser');
    }
}

// Fetch Weather by City
async function fetchWeatherByCity(city) {
    showLoading();
    try {
        const response = await fetch(
            `${API_BASE}/weather?q=${city}&appid=${API_KEY}&units=metric`
        );
        
        if (!response.ok) {
            throw new Error('City not found');
        }
        
        const data = await response.json();
        displayCurrentWeather(data);
        fetchForecast(data.coord.lat, data.coord.lon);
        addToSavedCities(city);
        clearError();
    } catch (error) {
        hideLoading();
        showError(error.message);
    }
}

// Fetch Weather by Coordinates
async function fetchWeatherByCoords(lat, lon) {
    showLoading();
    try {
        const response = await fetch(
            `${API_BASE}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        );
        
        if (!response.ok) {
            throw new Error('Unable to fetch weather');
        }
        
        const data = await response.json();
        displayCurrentWeather(data);
        fetchForecast(lat, lon);
        addToSavedCities(data.name);
        clearError();
    } catch (error) {
        hideLoading();
        showError(error.message);
    }
}

// Fetch 5-Day Forecast
async function fetchForecast(lat, lon) {
    try {
        const response = await fetch(
            `${API_BASE}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        );
        
        if (!response.ok) {
            throw new Error('Unable to fetch forecast');
        }
        
        const data = await response.json();
        displayForecast(data.list);
        hideLoading();
    } catch (error) {
        hideLoading();
        showError('Unable to fetch forecast: ' + error.message);
    }
}

// Display Current Weather
function displayCurrentWeather(data) {
    const { main, weather, wind, clouds, visibility, sys } = data;
    
    document.getElementById('cityName').textContent = `${data.name}, ${data.sys.country}`;
    document.getElementById('weatherDescription').textContent = weather[0].description;
    document.getElementById('temperature').textContent = Math.round(main.temp);
    document.getElementById('feelsLike').textContent = Math.round(main.feels_like) + '°C';
    document.getElementById('humidity').textContent = main.humidity + '%';
    document.getElementById('windSpeed').textContent = wind.speed + ' m/s';
    document.getElementById('pressure').textContent = main.pressure + ' hPa';
    document.getElementById('uvIndex').textContent = 'N/A'; // Requires separate API call
    document.getElementById('visibility').textContent = (visibility / 1000).toFixed(1) + ' km';
    
    // Update weather icon
    const iconCode = weather[0].icon;
    const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
    document.getElementById('weatherIcon').src = iconUrl;
    
    currentWeather.classList.remove('hidden');
    searchInput.value = '';
}

// Display 5-Day Forecast
function displayForecast(forecastList) {
    forecastContainer.innerHTML = '';
    
    // Get forecast for every 8th item (24 hours) for 5 days
    const dailyForecasts = [];
    for (let i = 0; i < forecastList.length; i += 8) {
        dailyForecasts.push(forecastList[i]);
    }
    
    dailyForecasts.forEach((forecast) => {
        const date = new Date(forecast.dt * 1000);
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-date">${date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
            <img src="https://openweathermap.org/img/wn/${forecast.weather[0].icon}.png" alt="Weather icon" class="forecast-icon">
            <div class="forecast-temp">${Math.round(forecast.main.temp)}°C</div>
            <div class="forecast-desc">${forecast.weather[0].description}</div>
        `;
        forecastContainer.appendChild(card);
    });
    
    forecastSection.classList.remove('hidden');
}

// Saved Cities Management
function addToSavedCities(city) {
    let cities = JSON.parse(localStorage.getItem(SAVED_CITIES_KEY)) || [];
    
    // Avoid duplicates
    if (!cities.includes(city)) {
        cities.unshift(city);
        if (cities.length > 5) {
            cities = cities.slice(0, 5);
        }
        localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(cities));
        loadSavedCities();
    }
}

function loadSavedCities() {
    const cities = JSON.parse(localStorage.getItem(SAVED_CITIES_KEY)) || [];
    savedCitiesList.innerHTML = '';
    
    if (cities.length === 0) {
        savedCitiesList.innerHTML = '<div class="empty-message">No saved cities yet. Search for a city to save it!</div>';
        return;
    }
    
    cities.forEach((city) => {
        const cityDiv = document.createElement('div');
        cityDiv.style.display = 'flex';
        cityDiv.style.flexDirection = 'column';
        cityDiv.style.alignItems = 'center';
        
        const button = document.createElement('button');
        button.className = 'city-button';
        button.textContent = city;
        button.addEventListener('click', () => fetchWeatherByCity(city));
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-city';
        removeBtn.textContent = 'Remove';
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeCity(city);
        });
        
        cityDiv.appendChild(button);
        cityDiv.appendChild(removeBtn);
        savedCitiesList.appendChild(cityDiv);
    });
}

function removeCity(city) {
    let cities = JSON.parse(localStorage.getItem(SAVED_CITIES_KEY)) || [];
    cities = cities.filter(c => c !== city);
    localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(cities));
    loadSavedCities();
}

// Error Handling
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    setTimeout(() => {
        errorMessage.classList.remove('show');
    }, 5000);
}

function clearError() {
    errorMessage.classList.remove('show');
}

// Loading State
function showLoading() {
    loading.classList.remove('hidden');
    currentWeather.classList.add('hidden');
    forecastSection.classList.add('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}