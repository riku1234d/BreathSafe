import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";

const BreathSafeDashboard = () => {
  // API Integration States
  const [apiData, setApiData] = useState(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  
  // Original states
  const [selectedLocation, setSelectedLocation] = useState("San Francisco");
  const [aqiValue, setAqiValue] = useState(72);
  const [animatedValue, setAnimatedValue] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [visibleSections, setVisibleSections] = useState(new Set());
  const [selectedTimeRange, setSelectedTimeRange] = useState("24h");
  const [typedText, setTypedText] = useState("");
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [pageLoaded, setPageLoaded] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [themeMode, setThemeMode] = useState("light");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [notification, setNotification] = useState(null);
  const [userSettings, setUserSettings] = useState({
    notifications: true,
    autoRefresh: true,
    detailedView: false,
  });
  const [activeTab, setActiveTab] = useState("overview");
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState(new Date());
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);
  const [pulseAnimation, setPulseAnimation] = useState(false);

  // Location states
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [locationSearchTerm, setLocationSearchTerm] = useState("");
  const [recentLocations, setRecentLocations] = useState(["San Francisco", "New York"]);
  const [usingCurrentLocation, setUsingCurrentLocation] = useState(false);
  const [favoriteLocations, setFavoriteLocations] = useState(["San Francisco"]);
  const [customLocationInput, setCustomLocationInput] = useState("");
  const [showCustomLocationForm, setShowCustomLocationForm] = useState(false);
  const [userLocation, setUserLocation] = useState(null);

  // Modal state management
  const [modalOpen, setModalOpen] = useState(false);
  const [modalClosing, setModalClosing] = useState(false);
  const [currentPollutant, setCurrentPollutant] = useState(null);
  const [modalContentLoaded, setModalContentLoaded] = useState(false);

  // Refs
  const heroRef = useRef(null);
  const aqiRef = useRef(null);
  const pollutantsRef = useRef(null);
  const metricsRef = useRef(null);
  const chartRef = useRef(null);
  const riskRef = useRef(null);
  const advisoryRef = useRef(null);
  const footerRef = useRef(null);
  const modalRef = useRef(null);
  const modalBackdropRef = useRef(null);
  const navbarRef = useRef(null);
  const lastScrollY = useRef(0);
  const locationDropdownRef = useRef(null);

  const fullText = "BreathSafe - Air Quality Intelligence";

  // API Key for API Ninjas
  const API_KEY = 'gCnKbnTBCVjpJHmcofmLqPpOYIzhFJhHHvAPdbet';

  // Notification function - MUST be defined before fetchAirQualityData
  const showNotification = useCallback((message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  // Function to fetch air quality data from API
  const fetchAirQualityData = useCallback(async (city) => {
    setApiLoading(true);
    setApiError(null);
    
    try {
      const response = await fetch(`https://api.api-ninjas.com/v1/airquality?city=${encodeURIComponent(city)}`, {
        method: 'GET',
        headers: {
          'X-Api-Key': API_KEY,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data && data.length > 0) {
        setApiData(data[0]);
        
        // Extract pollutant concentrations
        const pm25 = data[0].PM2_5_concentration || 0;
        const pm10 = data[0].PM10_concentration || 0;
        const o3 = data[0].O3_concentration || 0;
        const no2 = data[0].NO2_concentration || 0;
        const so2 = data[0].SO2_concentration || 0;
        const co = data[0].CO_concentration || 0;
        
        // Calculate AQI using simplified formula
        const calculatedAQI = Math.round(
          Math.max(
            pm25 * 2.1,
            pm10 * 1.4,
            o3 * 1.2,
            no2 * 1.5,
            so2 * 1.3,
            co * 10
          )
        );
        
        setAqiValue(calculatedAQI);
        setLastRefreshTime(new Date());
        
        showNotification(`Air quality data for ${city} updated successfully`, "success");
      } else {
        throw new Error("No air quality data available for this location");
      }
    } catch (error) {
      console.error("Error fetching air quality data:", error);
      setApiError(error.message);
      showNotification(`Failed to fetch air quality data: ${error.message}`, "error");
    } finally {
      setApiLoading(false);
    }
  }, []); // Remove showNotification from dependency array

  // Function to get city name from coordinates using reverse geocoding
  const getCityFromCoordinates = async (lat, lng) => {
    try {
      // Using Nominatim OpenStreetMap API for reverse geocoding
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await response.json();
      
      if (data && data.address) {
        // Try to get the city name from the response
        const city = data.address.city || data.address.town || data.address.village || data.address.county || "Unknown Location";
        return city;
      }
      return "Unknown Location";
    } catch (error) {
      console.error("Error getting city from coordinates:", error);
      return "Unknown Location";
    }
  };

  // Fetch data when component mounts or location changes
  useEffect(() => {
    if (selectedLocation) {
      const cityName = selectedLocation.split(',')[0].trim();
      fetchAirQualityData(cityName);
    }
  }, [selectedLocation, fetchAirQualityData]);

  // Get user's current location on component mount
  useEffect(() => {
    const getCurrentLocation = async () => {
      if (navigator.geolocation) {
        setUsingCurrentLocation(true);
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            setUserLocation({ lat: latitude, lng: longitude });
            
            // Get city name from coordinates
            const cityName = await getCityFromCoordinates(latitude, longitude);
            
            if (cityName !== "Unknown Location") {
              setSelectedLocation(cityName);
              showNotification(`Using your current location: ${cityName}`, "success");
            } else {
              showNotification("Unable to determine your city name", "warning");
              // Keep default location if we can't determine the city
            }
            
            setUsingCurrentLocation(false);
          },
          (error) => {
            console.error("Geolocation error:", error);
            showNotification("Unable to get your location", "error");
            setUsingCurrentLocation(false);
            // Keep default location if geolocation fails
          }
        );
      } else {
        showNotification("Geolocation is not supported by your browser", "error");
      }
    };

    // Only get current location on initial load if we don't have a selected location
    if (!selectedLocation || selectedLocation === "San Francisco") {
      getCurrentLocation();
    }
  }, []); // Empty dependency array to run only on mount

  // Enhanced locations data with regions and weather
  const locations = [
    { id: 1, name: "San Francisco", aqi: aqiValue, region: "West Coast", weather: "Foggy", icon: "bi-cloud-fog" },
    { id: 2, name: "New York", aqi: 85, region: "Northeast", weather: "Cloudy", icon: "bi-cloud" },
    { id: 3, name: "Los Angeles", aqi: 102, region: "West Coast", weather: "Sunny", icon: "bi-sun" },
    { id: 4, name: "Chicago", aqi: 68, region: "Midwest", weather: "Windy", icon: "bi-wind" },
    { id: 5, name: "Miami", aqi: 45, region: "Southeast", weather: "Humid", icon: "bi-droplet" },
    { id: 6, name: "Seattle", aqi: 38, region: "West Coast", weather: "Rainy", icon: "bi-cloud-rain" },
    { id: 7, name: "Denver", aqi: 55, region: "Mountain", weather: "Snowy", icon: "bi-snow" },
    { id: 8, name: "Boston", aqi: 62, region: "Northeast", weather: "Partly Cloudy", icon: "bi-cloud-sun" },
  ];

  // Group locations by region
  const locationsByRegion = locations.reduce((acc, location) => {
    if (!acc[location.region]) {
      acc[location.region] = [];
    }
    acc[location.region].push(location);
    return acc;
  }, {});

  // Filter locations based on search term
  const filteredLocations = locations.filter(location => 
    location.name.toLowerCase().includes(locationSearchTerm.toLowerCase())
  );

  // Enhanced pollutant data with API values
  const pollutants = [
    {
      name: "PM2.5",
      value: apiData?.PM2_5_concentration || 35.2,
      unit: "μg/m³",
      icon: "bi-cloud-haze2",
      limit: 35,
      status: (apiData?.PM2_5_concentration || 35.2) <= 35 ? "good" : (apiData?.PM2_5_concentration || 35.2) <= 75 ? "moderate" : "poor",
      color: (apiData?.PM2_5_concentration || 35.2) <= 35 ? "#10b981" : (apiData?.PM2_5_concentration || 35.2) <= 75 ? "#f59e0b" : "#ef4444",
      description: "Fine particulate matter with diameter less than 2.5 micrometers",
      sources: ["Vehicle emissions", "Industrial processes", "Wildfires", "Construction"],
      healthEffects: {
        short: ["Eye irritation", "Coughing", "Asthma aggravation", "Reduced lung function"],
        long: ["Chronic respiratory diseases", "Cardiovascular problems", "Lung cancer risk"],
      },
      safeLevel: "0-12 μg/m³",
      whoGuideline: "5 μg/m³",
      trend: "stable",
      affectedGroups: ["Children", "Elderly", "Asthmatics", "Heart patients"],
      protection: ["N95 masks", "Air purifiers", "Avoid outdoor exercise"],
      regulations: {
        us: "35 μg/m³",
        eu: "25 μg/m³",
        china: "35 μg/m³",
      },
    },
    {
      name: "PM10",
      value: apiData?.PM10_concentration || 52.8,
      unit: "μg/m³",
      icon: "bi-wind",
      limit: 50,
      status: (apiData?.PM10_concentration || 52.8) <= 50 ? "good" : (apiData?.PM10_concentration || 52.8) <= 100 ? "moderate" : "poor",
      color: (apiData?.PM10_concentration || 52.8) <= 50 ? "#10b981" : (apiData?.PM10_concentration || 52.8) <= 100 ? "#f59e0b" : "#ef4444",
      description: "Coarse particulate matter with diameter less than 10 micrometers",
      sources: ["Dust", "Pollen", "Industrial crushing", "Road dust"],
      healthEffects: {
        short: ["Eye irritation", "Coughing", "Asthma aggravation"],
        long: ["Chronic bronchitis", "Reduced lung function"],
      },
      safeLevel: "0-54 μg/m³",
      whoGuideline: "20 μg/m³",
      trend: "stable",
      affectedGroups: ["Children", "Elderly", "COPD patients"],
      protection: ["Dust masks", "Avoid dusty areas"],
      regulations: {
        us: "150 μg/m³",
        eu: "40 μg/m³",
        china: "70 μg/m³",
      },
    },
    {
      name: "CO",
      value: apiData?.CO_concentration || 0.8,
      unit: "mg/m³",
      icon: "bi-cloud-fog",
      limit: 10,
      status: (apiData?.CO_concentration || 0.8) <= 10 ? "good" : (apiData?.CO_concentration || 0.8) <= 20 ? "moderate" : "poor",
      color: (apiData?.CO_concentration || 0.8) <= 10 ? "#10b981" : (apiData?.CO_concentration || 0.8) <= 20 ? "#f59e0b" : "#ef4444",
      description: "Carbon monoxide - colorless, odorless gas",
      sources: ["Vehicle exhaust", "Faulty heating", "Industrial processes", "Gas stoves"],
      healthEffects: {
        short: ["Headaches", "Dizziness", "Nausea", "Chest pain"],
        long: ["Heart disease", "Cognitive impairment", "Birth defects"],
      },
      safeLevel: "0-9 ppm",
      whoGuideline: "10 mg/m³",
      trend: "decreasing",
      affectedGroups: ["Pregnant women", "Heart patients", "Elderly"],
      protection: ["CO detectors", "Proper ventilation"],
      regulations: {
        us: "9 ppm",
        eu: "10 mg/m³",
        china: "10 mg/m³",
      },
    },
    {
      name: "NO₂",
      value: apiData?.NO2_concentration || 42.3,
      unit: "ppb",
      icon: "bi-building",
      limit: 53,
      status: (apiData?.NO2_concentration || 42.3) <= 53 ? "good" : (apiData?.NO2_concentration || 42.3) <= 100 ? "moderate" : "poor",
      color: (apiData?.NO2_concentration || 42.3) <= 53 ? "#10b981" : (apiData?.NO2_concentration || 42.3) <= 100 ? "#f59e0b" : "#ef4444",
      description: "Nitrogen dioxide - reddish-brown gas",
      sources: ["Vehicle emissions", "Power plants", "Industrial boilers", "Gas stoves"],
      healthEffects: {
        short: ["Airway inflammation", "Asthma symptoms", "Reduced lung function"],
        long: ["Chronic respiratory diseases", "Increased infections", "Lung development issues"],
      },
      safeLevel: "0-53 ppb",
      whoGuideline: "40 μg/m³",
      trend: "stable",
      affectedGroups: ["Asthmatics", "Children", "Elderly"],
      protection: ["Avoid traffic", "Air purifiers", "Limit rush hour exercise"],
      regulations: {
        us: "53 ppb",
        eu: "40 μg/m³",
        china: "80 μg/m³",
      },
    },
    {
      name: "SO₂",
      value: apiData?.SO2_concentration || 8.5,
      unit: "ppb",
      icon: "bi-fire",
      limit: 75,
      status: (apiData?.SO2_concentration || 8.5) <= 75 ? "good" : (apiData?.SO2_concentration || 8.5) <= 150 ? "moderate" : "poor",
      color: (apiData?.SO2_concentration || 8.5) <= 75 ? "#10b981" : (apiData?.SO2_concentration || 8.5) <= 150 ? "#f59e0b" : "#ef4444",
      description: "Sulfur dioxide - colorless gas",
      sources: ["Fossil fuel combustion", "Industrial processes", "Volcanoes", "Paper manufacturing"],
      healthEffects: {
        short: ["Breathing difficulties", "Eye irritation", "Coughing"],
        long: ["Chronic bronchitis", "Aggravated asthma", "Reduced lung function"],
      },
      safeLevel: "0-75 ppb",
      whoGuideline: "20 μg/m³",
      trend: "decreasing",
      affectedGroups: ["Asthmatics", "Children", "Elderly"],
      protection: ["Stay indoors", "Air conditioning", "Masks"],
      regulations: {
        us: "75 ppb",
        eu: "125 μg/m³",
        china: "150 μg/m³",
      },
    },
    {
      name: "O₃",
      value: apiData?.O3_concentration || 65.4,
      unit: "ppb",
      icon: "bi-sun",
      limit: 70,
      status: (apiData?.O3_concentration || 65.4) <= 70 ? "good" : (apiData?.O3_concentration || 65.4) <= 150 ? "moderate" : "poor",
      color: (apiData?.O3_concentration || 65.4) <= 70 ? "#10b981" : (apiData?.O3_concentration || 65.4) <= 150 ? "#f59e0b" : "#ef4444",
      description: "Ground-level ozone formed by chemical reactions",
      sources: ["Vehicle precursors", "Industrial precursors", "Chemical reactions", "Paints"],
      healthEffects: {
        short: ["Chest pain", "Throat irritation", "Reduced lung function"],
        long: ["Chronic diseases", "Permanent lung damage", "Increased asthma"],
      },
      safeLevel: "0-70 ppb",
      whoGuideline: "100 μg/m³",
      trend: "increasing",
      affectedGroups: ["Outdoor workers", "Children", "Asthmatics"],
      protection: ["Avoid afternoon outdoor", "Check forecasts", "Stay indoors"],
      regulations: {
        us: "70 ppb",
        eu: "120 μg/m³",
        china: "160 μg/m³",
      },
    },
  ];

  // Metric cards data
  const metrics = [
    { name: "Temperature", value: "22°C", icon: "bi-thermometer-half", color: "#f59e0b" },
    { name: "Humidity", value: "65%", icon: "bi-droplet", color: "#3b82f6" },
    { name: "Wind Speed", value: "12 km/h", icon: "bi-wind", color: "#10b981" },
    { name: "UV Index", value: "6", icon: "bi-sun", color: "#f97316" },
  ];

  // Chart data for different time ranges
  const chartData = {
    "24h": [
      { time: "00:00", value: 45 },
      { time: "04:00", value: 52 },
      { time: "08:00", value: 68 },
      { time: "12:00", value: aqiValue },
      { time: "16:00", value: 78 },
      { time: "20:00", value: 65 },
      { time: "24:00", value: 58 },
    ],
    "7d": [
      { time: "Mon", value: 65 },
      { time: "Tue", value: 72 },
      { time: "Wed", value: 68 },
      { time: "Thu", value: 75 },
      { time: "Fri", value: 80 },
      { time: "Sat", value: 85 },
      { time: "Sun", value: aqiValue },
    ],
    "30d": [
      { time: "Week 1", value: 68 },
      { time: "Week 2", value: 72 },
      { time: "Week 3", value: 75 },
      { time: "Week 4", value: aqiValue },
    ],
  };

  const currentChartData = chartData[selectedTimeRange];
  const maxValue = Math.max(...currentChartData.map((d) => d.value));

  // Health advisory based on AQI
  const getHealthAdvisory = useCallback(() => {
    if (aqiValue <= 50) {
      return {
        level: "Low Risk",
        color: "#10b981",
        icon: "bi-shield-check",
        tips: [
          "Air quality is satisfactory for outdoor activities",
          "Perfect time for exercise and outdoor sports",
          "No health impacts expected for the general population",
        ],
        recommendations: [
          "Enjoy outdoor activities",
          "Open windows for ventilation",
          "Normal indoor activities",
        ],
      };
    } else if (aqiValue <= 100) {
      return {
        level: "Medium Risk",
        color: "#f59e0b",
        icon: "bi-shield-exclamation",
        tips: [
          "Sensitive individuals should limit prolonged outdoor exertion",
          "Consider wearing N95 masks if you have respiratory conditions",
          "Keep windows closed during peak pollution hours (10am-6pm)",
        ],
        recommendations: [
          "Limit outdoor exercise",
          "Use air purifiers indoors",
          "Wear masks if sensitive",
        ],
      };
    } else {
      return {
        level: "High Risk",
        color: "#ef4444",
        icon: "bi-shield-x",
        tips: [
          "Avoid all prolonged outdoor activities",
          "Wear N95 or P100 masks when going outside",
          "Keep indoor air purifiers running on high settings",
          "Seek immediate medical attention if experiencing breathing difficulties",
        ],
        recommendations: [
          "Stay indoors",
          "Use high-efficiency air purifiers",
          "Wear proper respiratory protection",
        ],
      };
    }
  }, [aqiValue]);

  const healthAdvisory = getHealthAdvisory();

  // Determine AQI status and color
  const getAQIStatus = useCallback((value) => {
    if (value <= 50)
      return {
        status: "Good",
        color: "#10b981",
        bg: "linear-gradient(135deg, #d1fae5, #a7f3d0)",
        icon: "bi-emoji-smile",
        gradient: "linear-gradient(135deg, #10b981, #059669)",
        shadow: "0 20px 60px rgba(16, 185, 129, 0.4)",
      };
    if (value <= 100)
      return {
        status: "Moderate",
        color: "#f59e0b",
        bg: "linear-gradient(135deg, #fed7aa, #fdba74)",
        icon: "bi-emoji-neutral",
        gradient: "linear-gradient(135deg, #f59e0b, #d97706)",
        shadow: "0 20px 60px rgba(245, 158, 11, 0.4)",
      };
    if (value <= 150)
      return {
        status: "Poor",
        color: "#fb923c",
        bg: "linear-gradient(135deg, #ffedd5, #fed7aa)",
        icon: "bi-emoji-frown",
        gradient: "linear-gradient(135deg, #fb923c, #f97316)",
        shadow: "0 20px 60px rgba(251, 146, 60, 0.4)",
      };
    return {
      status: "Severe",
      color: "#ef4444",
      bg: "linear-gradient(135deg, #fee2e2, #fecaca)",
      icon: "bi-emoji-dizzy",
      gradient: "linear-gradient(135deg, #ef4444, #dc2626)",
      shadow: "0 20px 60px rgba(239, 68, 68, 0.4)",
    };
  }, []);

  const aqiStatus = getAQIStatus(aqiValue);

  // Custom SVG Line Chart Component
  const LineChart = ({ data, maxValue }) => {
    const [chartVisible, setChartVisible] = useState(false);
    const [hoveredPoint, setHoveredPoint] = useState(null);

    useEffect(() => {
      if (visibleSections.has("chart")) {
        setTimeout(() => setChartVisible(true), 300);
      }
    }, [visibleSections]);

    const width = 100;
    const height = 60;
    const padding = 5;

    const points = data
      .map((point, index) => {
        const x = padding + (index / (data.length - 1)) * (width - 2 * padding);
        const y = height - padding - (point.value / maxValue) * (height - 2 * padding);
        return `${x},${y}`;
      })
      .join(" ");

    return (
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "100%" }}>
        <defs>
          <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map((value) => (
          <line
            key={value}
            x1={padding}
            y1={height - padding - (value / 100) * (height - 2 * padding)}
            x2={width - padding}
            y2={height - padding - (value / 100) * (height - 2 * padding)}
            stroke="#e5e7eb"
            strokeWidth="0.5"
            strokeDasharray="2,2"
          />
        ))}

        {/* Area fill */}
        <path
          d={`M ${padding},${height - padding} ${points} ${width - padding},${height - padding}`}
          fill="url(#chartGradient)"
          style={{ opacity: chartVisible ? 1 : 0, transition: "opacity 1.5s ease-in-out" }}
        />

        {/* Line */}
        <polyline
          points={points}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#glow)"
          style={{
            strokeDasharray: chartVisible ? "0" : "1000",
            strokeDashoffset: chartVisible ? "0" : "1000",
            transition: "stroke-dasharray 2.5s ease-in-out, stroke-dashoffset 2.5s ease-in-out",
          }}
        />

        {/* Data points */}
        {data.map((point, index) => {
          const x = padding + (index / (data.length - 1)) * (width - 2 * padding);
          const y = height - padding - (point.value / maxValue) * (height - 2 * padding);
          const isHovered = hoveredPoint === index;
          return (
            <g key={index}>
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 6 : 4}
                fill="#3b82f6"
                stroke="white"
                strokeWidth="2"
                style={{
                  opacity: chartVisible ? 1 : 0,
                  transform: chartVisible ? "scale(1)" : "scale(0)",
                  transformOrigin: `${x}px ${y}px`,
                  transition: `opacity 0.3s ease-in-out ${index * 0.15}s, transform 0.3s ease-in-out ${index * 0.15}s, r 0.2s ease-in-out`,
                  cursor: "pointer",
                }}
                onMouseEnter={() => setHoveredPoint(index)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
              {isHovered && (
                <g>
                  <rect
                    x={x - 20}
                    y={y - 25}
                    width="40"
                    height="20"
                    rx="4"
                    fill="rgba(0, 0, 0, 0.8)"
                  />
                  <text x={x} y={y - 10} textAnchor="middle" fill="white" fontSize="10">
                    {point.value}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  // Animated Gauge Component
  const GaugeChart = () => {
    const [gaugeValue, setGaugeValue] = useState(0);

    useEffect(() => {
      if (visibleSections.has("risk")) {
        setTimeout(() => setGaugeValue((aqiValue / 200) * 100), 500);
      }
    }, [visibleSections, aqiValue]);

    const radius = 45;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (gaugeValue / 100) * circumference;

    return (
      <div className="gauge-container">
        <svg width="120" height="120" className="gauge-svg">
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke="#e5e7eb"
            strokeWidth="10"
            fill="none"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke={healthAdvisory.color}
            strokeWidth="10"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
            style={{
              transition: "stroke-dashoffset 2.5s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          />
        </svg>
        <div className="gauge-text">
          <div className="gauge-value">{Math.round(gaugeValue)}%</div>
        </div>
      </div>
    );
  };

  // Odometer-style number animation
  const OdometerNumber = ({ value, suffix = "" }) => {
    const [displayValue, setDisplayValue] = useState("0");

    useEffect(() => {
      const duration = 2000;
      const steps = 30;
      const increment = parseInt(value) / steps;
      let current = 0;

      const timer = setInterval(() => {
        current += increment;
        if (current >= parseInt(value)) {
          setDisplayValue(value);
          clearInterval(timer);
        } else {
          setDisplayValue(Math.round(current).toString());
        }
      }, duration / steps);

      return () => clearInterval(timer);
    }, [value]);

    return (
      <span className="odometer-number">
        {displayValue}
        {suffix}
      </span>
    );
  };

  // Location Selector Component
  const LocationSelector = () => {
    const currentLocation = locations.find((loc) => loc.name === selectedLocation);
    const currentAQI = currentLocation?.aqi || aqiValue;

    const getCurrentLocation = () => {
      if (navigator.geolocation) {
        setUsingCurrentLocation(true);
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            setUserLocation({ lat: latitude, lng: longitude });
            
            // Get city name from coordinates
            const cityName = await getCityFromCoordinates(latitude, longitude);
            
            if (cityName !== "Unknown Location") {
              setSelectedLocation(cityName);
              showNotification(`Using your current location: ${cityName}`, "success");
            } else {
              showNotification("Unable to determine your city name", "warning");
            }
            
            setUsingCurrentLocation(false);
          },
          (error) => {
            showNotification("Unable to get your location", "error");
            setUsingCurrentLocation(false);
          }
        );
      } else {
        showNotification("Geolocation is not supported by your browser", "error");
      }
    };

    const toggleFavoriteLocation = (locationName) => {
      if (favoriteLocations.includes(locationName)) {
        setFavoriteLocations(favoriteLocations.filter(loc => loc !== locationName));
        showNotification(`Removed ${locationName} from favorites`, "info");
      } else {
        setFavoriteLocations([...favoriteLocations, locationName]);
        showNotification(`Added ${locationName} to favorites`, "success");
      }
    };

    const addCustomLocation = () => {
      if (customLocationInput.trim()) {
        const newLocation = {
          id: locations.length + 1,
          name: customLocationInput,
          aqi: Math.floor(Math.random() * 100) + 20,
          region: "Custom",
          weather: "Unknown",
          icon: "bi-geo-alt"
        };
        
        locations.unshift(newLocation);
        setSelectedLocation(customLocationInput);
        setCustomLocationInput("");
        setShowCustomLocationForm(false);
        showNotification(`Added ${customLocationInput} to your locations`, "success");
      }
    };

    const selectLocation = (locationName) => {
      setSelectedLocation(locationName);
      setLocationDropdownOpen(false);
      
      if (!recentLocations.includes(locationName)) {
        setRecentLocations([locationName, ...recentLocations.slice(0, 4)]);
      }
      
      showNotification(`Location changed to ${locationName}`);
    };

    useEffect(() => {
      const handleClickOutside = (event) => {
        if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target)) {
          setLocationDropdownOpen(false);
        }
      };

      if (locationDropdownOpen) {
        document.addEventListener('mousedown', handleClickOutside);
      }

      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [locationDropdownOpen]);

    return (
      <div className="enhanced-location-selector" ref={locationDropdownRef}>
        <div 
          className={`location-selector-trigger ${locationDropdownOpen ? 'active' : ''}`}
          onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
          aria-label="Select location"
          aria-expanded={locationDropdownOpen}
          role="button"
          tabIndex="0"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setLocationDropdownOpen(!locationDropdownOpen);
            }
          }}
        >
          <div className="location-display">
            <i className="bi bi-geo-alt-fill location-icon"></i>
            <div className="location-text">
              <div className="selected-location">{selectedLocation}</div>
              <div className="location-details">
                {currentLocation?.weather && (
                  <span className="weather-info">
                    <i className={`bi ${currentLocation.icon}`}></i> {currentLocation.weather}
                  </span>
                )}
                <span className="aqi-preview">AQI: {currentAQI}</span>
              </div>
            </div>
          </div>
          <div className="location-actions">
            <div className="aqi-badge">
              <span className="aqi-value">{currentAQI}</span>
              <span className="aqi-label">AQI</span>
            </div>
            <i className={`bi ${locationDropdownOpen ? 'bi-chevron-up' : 'bi-chevron-down'} dropdown-arrow`}></i>
          </div>
        </div>

        {locationDropdownOpen && (
          <div className="location-dropdown">
            <div className="dropdown-header">
              <div className="search-container">
                <i className="bi bi-search search-icon"></i>
                <input
                  type="text"
                  placeholder="Search locations..."
                  value={locationSearchTerm}
                  onChange={(e) => setLocationSearchTerm(e.target.value)}
                  className="location-search"
                  autoFocus
                />
              </div>
              <button
                className="current-location-btn"
                onClick={getCurrentLocation}
                disabled={usingCurrentLocation}
              >
                {usingCurrentLocation ? (
                  <>
                    <div className="spinner-border spinner-border-sm me-2" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    Getting location...
                  </>
                ) : (
                  <>
                    <i className="bi bi-crosshair me-2"></i>
                    Use Current Location
                  </>
                )}
              </button>
            </div>

            <div className="dropdown-content">
              {recentLocations.length > 0 && (
                <div className="location-section">
                  <div className="section-header">
                    <i className="bi bi-clock-history me-2"></i>
                    Recent Locations
                  </div>
                  <div className="location-list">
                    {recentLocations.map((locationName, index) => {
                      const location = locations.find(loc => loc.name === locationName);
                      return (
                        <div
                          key={`recent-${index}`}
                          className="location-item"
                          onClick={() => selectLocation(locationName)}
                        >
                          <div className="location-info">
                            <div className="location-name">{locationName}</div>
                            <div className="location-meta">
                              {location?.aqi && <span className="location-aqi">AQI: {location.aqi}</span>}
                              {location?.weather && <span className="location-weather">{location.weather}</span>}
                            </div>
                          </div>
                          <div className="location-actions">
                            <button
                              className="favorite-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavoriteLocation(locationName);
                              }}
                            >
                              <i className={`bi ${favoriteLocations.includes(locationName) ? 'bi-star-fill' : 'bi-star'}`}></i>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {favoriteLocations.length > 0 && (
                <div className="location-section">
                  <div className="section-header">
                    <i className="bi bi-star-fill me-2"></i>
                    Favorite Locations
                  </div>
                  <div className="location-list">
                    {favoriteLocations.map((locationName, index) => {
                      const location = locations.find(loc => loc.name === locationName);
                      return (
                        <div
                          key={`favorite-${index}`}
                          className="location-item"
                          onClick={() => selectLocation(locationName)}
                        >
                          <div className="location-info">
                            <div className="location-name">{locationName}</div>
                            <div className="location-meta">
                              {location?.aqi && <span className="location-aqi">AQI: {location.aqi}</span>}
                              {location?.weather && <span className="location-weather">{location.weather}</span>}
                            </div>
                          </div>
                          <div className="location-actions">
                            <button
                              className="favorite-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavoriteLocation(locationName);
                              }}
                            >
                              <i className="bi bi-star-fill"></i>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {Object.entries(locationsByRegion).map(([region, regionLocations]) => (
                <div key={region} className="location-section">
                  <div className="section-header">
                    <i className="bi bi-geo-alt me-2"></i>
                    {region}
                  </div>
                  <div className="location-list">
                    {regionLocations.filter(location => 
                      location.name.toLowerCase().includes(locationSearchTerm.toLowerCase())
                    ).map((location) => (
                      <div
                        key={location.id}
                        className="location-item"
                        onClick={() => selectLocation(location.name)}
                      >
                        <div className="location-info">
                          <div className="location-name">{location.name}</div>
                          <div className="location-meta">
                            <span className="location-aqi">AQI: {location.aqi}</span>
                            <span className="location-weather">
                              <i className={`bi ${location.icon}`}></i> {location.weather}
                            </span>
                          </div>
                        </div>
                        <div className="location-actions">
                          <button
                            className="favorite-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavoriteLocation(location.name);
                            }}
                          >
                            <i className={`bi ${favoriteLocations.includes(location.name) ? 'bi-star-fill' : 'bi-star'}`}></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div className="location-section">
                <div className="section-header">
                  <i className="bi bi-plus-circle me-2"></i>
                  Custom Location
                </div>
                {showCustomLocationForm ? (
                  <div className="custom-location-form">
                    <input
                      type="text"
                      placeholder="Enter location name..."
                      value={customLocationInput}
                      onChange={(e) => setCustomLocationInput(e.target.value)}
                      className="custom-location-input"
                      autoFocus
                    />
                    <div className="form-actions">
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={addCustomLocation}
                      >
                        Add
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => {
                          setShowCustomLocationForm(false);
                          setCustomLocationInput("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="add-location-btn"
                    onClick={() => setShowCustomLocationForm(true)}
                  >
                    <i className="bi bi-plus-circle me-2"></i>
                    Add Custom Location
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Settings sidebar component
  const SettingsSidebar = () => (
    <div className={`settings-sidebar ${isSidebarOpen ? "open" : ""}`}>
      <div className="sidebar-header">
        <h4>Settings</h4>
        <button className="close-btn" onClick={() => setIsSidebarOpen(false)}>
          <i className="bi bi-x-lg"></i>
        </button>
      </div>
      <div className="sidebar-content">
        <div className="settings-section">
          <h5>Display</h5>
          <div className="setting-item">
            <span>Theme Mode</span>
            <button
              className={`theme-toggle ${themeMode}`}
              onClick={toggleTheme}
            >
              {themeMode === "dark" ? "🌙" : "☀️"}
            </button>
          </div>
          <div className="setting-item">
            <span>Language</span>
            <select
              className="language-select"
              value={selectedLanguage}
              onChange={(e) => {
                setSelectedLanguage(e.target.value);
                showNotification("Language preference saved");
              }}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
            </select>
          </div>
        </div>

        <div className="settings-section">
          <h5>Preferences</h5>
          {Object.entries(userSettings).map(([key, value]) => (
            <div className="setting-item" key={key}>
              <span>{key.replace(/([A-Z])/g, " $1")}</span>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={value}
                  onChange={() => toggleUserSetting(key)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          ))}
        </div>

        <div className="settings-section">
          <h5>Data Sources</h5>
          <div className="data-source">
            <i className="bi bi-cloud-check me-2"></i>
            <span>API Ninjas Air Quality</span>
            <span className={`status-dot ${apiError ? '' : 'active'}`}></span>
          </div>
          <div className="data-source">
            <i className="bi bi-cloud-check me-2"></i>
            <span>Weather API</span>
            <span className="status-dot active"></span>
          </div>
          <div className="data-source">
            <i className="bi bi-cloud-check me-2"></i>
            <span>Health API</span>
            <span className="status-dot active"></span>
          </div>
        </div>

        <button
          className="btn btn-primary w-100 mt-3"
          onClick={() => {
            localStorage.setItem(
              "breathsafe_settings",
              JSON.stringify({
                userSettings,
                selectedLanguage,
                themeMode,
              }),
            );
            showNotification("Settings saved successfully", "success");
          }}
        >
          <i className="bi bi-save me-2"></i>
          Save Settings
        </button>
      </div>
    </div>
  );

  // Pollutant Modal Component
  const PollutantModal = () => {
    useEffect(() => {
      if (modalOpen && currentPollutant) {
        document.body.style.overflow = "hidden";
        setTimeout(() => setModalContentLoaded(true), 100);
      } else {
        document.body.style.overflow = "unset";
        setModalContentLoaded(false);
      }
    }, [modalOpen, currentPollutant]);

    useEffect(() => {
      const handleKeyDown = (e) => {
        if (e.key === "Escape" && modalOpen && !modalClosing) {
          closeModal();
        }
      };

      if (modalOpen) {
        window.addEventListener("keydown", handleKeyDown);
      }

      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [modalOpen, modalClosing]);

    const closeModal = () => {
      if (!modalClosing) {
        setModalClosing(true);
        setTimeout(() => {
          setModalOpen(false);
          setModalClosing(false);
          setCurrentPollutant(null);
        }, 300);
      }
    };

    const handleBackdropClick = (e) => {
      if (e.target === modalBackdropRef.current) {
        closeModal();
      }
    };

    const safePercentage = currentPollutant
      ? (currentPollutant.value / currentPollutant.limit) * 100
      : 0;

    if (!modalOpen && !modalClosing) return null;

    return createPortal(
      <div
        className={`pollutant-modal-backdrop ${modalOpen ? "open" : ""} ${modalClosing ? "closing" : ""}`}
        ref={modalBackdropRef}
        onClick={handleBackdropClick}
      >
        <div
          className={`pollutant-modal-content ${modalOpen ? "open" : ""} ${modalClosing ? "closing" : ""}`}
          ref={modalRef}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="modal-header"
            style={{
              background: `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color + "20" : "#f8fafc"}, ${currentPollutant ? currentPollutant.color + "05" : "#ffffff"})`,
              borderBottom: `1px solid ${currentPollutant ? currentPollutant.color + "30" : "#e5e7eb"}`,
            }}
          >
            <div className="d-flex align-items-center">
              <div
                className="pollutant-icon-large me-3"
                style={{
                  color: currentPollutant ? currentPollutant.color : undefined,
                  background: `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color + "20" : "#f8fafc"}, ${currentPollutant ? currentPollutant.color + "05" : "#ffffff"})`,
                  boxShadow: `0 8px 25px ${currentPollutant ? currentPollutant.color + "25" : "rgba(0,0,0,0.1)"}`,
                }}
              >
                <i className={`bi ${currentPollutant ? currentPollutant.icon : ""}`}></i>
              </div>
              <div>
                <h3 className="mb-1">{currentPollutant ? currentPollutant.name : ""}</h3>
                <p className="mb-0 text-muted">{currentPollutant ? currentPollutant.description : ""}</p>
              </div>
            </div>
            <button className="close-btn" onClick={closeModal}>
              <i className="bi bi-x-lg"></i>
            </button>
          </div>

          <div className="pollutant-modal-body">
            {!modalContentLoaded ? (
              <div className="modal-loading">
                <div className="loading-spinner"></div>
                <p>Loading detailed information...</p>
              </div>
            ) : (
              <>
                <div
                  className="status-card mb-4"
                  style={{
                    borderColor: currentPollutant ? currentPollutant.color : undefined,
                    background: `linear-gradient(135deg, #ffffff, ${currentPollutant ? currentPollutant.color + "05" : "#ffffff"})`,
                    boxShadow: `0 10px 25px ${currentPollutant ? currentPollutant.color + "15" : "rgba(0,0,0,0.1)"}`,
                  }}
                >
                  <div className="row align-items-center">
                    <div className="col-md-3 text-center">
                      <div
                        className="current-value"
                        style={{ color: currentPollutant ? currentPollutant.color : undefined }}
                      >
                        {currentPollutant ? currentPollutant.value : ""}
                      </div>
                      <div className="current-unit">{currentPollutant ? currentPollutant.unit : ""}</div>
                      <div
                        className={`status-indicator ${currentPollutant ? currentPollutant.status : ""}`}
                        style={{
                          background: `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color + "20" : "#f8fafc"}, ${currentPollutant ? currentPollutant.color + "10" : "#ffffff"})`,
                          color: currentPollutant ? currentPollutant.color : undefined,
                        }}
                      >
                        {currentPollutant ? currentPollutant.status : ""}
                      </div>
                    </div>
                    <div className="col-md-9">
                      <div className="progress-container">
                        <div className="d-flex justify-content-between mb-2">
                          <span className="label">Current Level</span>
                          <span className="percentage">{Math.round(safePercentage)}% of limit</span>
                        </div>
                        <div className="progress">
                          <div
                            className="progress-bar"
                            style={{
                              width: `${Math.min(safePercentage, 100)}%`,
                              backgroundColor: currentPollutant ? currentPollutant.color : undefined,
                              boxShadow: `0 0 10px ${currentPollutant ? currentPollutant.color + "50" : "rgba(0,0,0,0.1)"}`,
                            }}
                          ></div>
                        </div>
                      </div>
                      <div className="row mt-3 text-center">
                        <div className="col-4">
                          <div className="standard-label">EPA Standard</div>
                          <div className="standard-value">{currentPollutant ? currentPollutant.safeLevel : ""}</div>
                        </div>
                        <div className="col-4">
                          <div className="standard-label">WHO Guideline</div>
                          <div className="standard-value">{currentPollutant ? currentPollutant.whoGuideline : ""}</div>
                        </div>
                        <div className="col-4">
                          <div className="standard-label">Trend</div>
                          <div
                            className={`trend-value ${currentPollutant ? currentPollutant.trend : ""}`}
                            style={{
                              color: currentPollutant && currentPollutant.trend === "increasing" ? "#ef4444" : currentPollutant && currentPollutant.trend === "decreasing" ? "#10b981" : "#f59e0b",
                            }}
                          >
                            <i className={`bi bi-${currentPollutant && currentPollutant.trend === "increasing" ? "arrow-up" : currentPollutant && currentPollutant.trend === "decreasing" ? "arrow-down" : "dash"} me-1`}></i>
                            {currentPollutant ? currentPollutant.trend : ""}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <ul
                  className="nav nav-tabs mb-4"
                  style={{
                    borderBottom: `2px solid ${currentPollutant ? currentPollutant.color + "20" : "#e5e7eb"}`,
                  }}
                >
                  <li className="nav-item">
                    <button
                      className={`nav-link ${activeTab === "overview" ? "active" : ""}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveTab("overview");
                      }}
                      style={{
                        color: activeTab === "overview" ? "white" : currentPollutant ? currentPollutant.color : undefined,
                        background: activeTab === "overview" ? `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color : "#3b82f6"}, ${currentPollutant ? currentPollutant.color + "dd" : "#2563eb"})` : "transparent",
                      }}
                    >
                      <i className="bi bi-info-circle me-2"></i>Overview
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link ${activeTab === "health" ? "active" : ""}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveTab("health");
                      }}
                      style={{
                        color: activeTab === "health" ? "white" : currentPollutant ? currentPollutant.color : undefined,
                        background: activeTab === "health" ? `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color : "#3b82f6"}, ${currentPollutant ? currentPollutant.color + "dd" : "#2563eb"})` : "transparent",
                      }}
                    >
                      <i className="bi bi-heart-pulse me-2"></i>Health Effects
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link ${activeTab === "sources" ? "active" : ""}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveTab("sources");
                      }}
                      style={{
                        color: activeTab === "sources" ? "white" : currentPollutant ? currentPollutant.color : undefined,
                        background: activeTab === "sources" ? `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color : "#3b82f6"}, ${currentPollutant ? currentPollutant.color + "dd" : "#2563eb"})` : "transparent",
                      }}
                    >
                      <i className="bi bi-factory me-2"></i>Sources
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link ${activeTab === "protection" ? "active" : ""}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveTab("protection");
                      }}
                      style={{
                        color: activeTab === "protection" ? "white" : currentPollutant ? currentPollutant.color : undefined,
                        background: activeTab === "protection" ? `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color : "#3b82f6"}, ${currentPollutant ? currentPollutant.color + "dd" : "#2563eb"})` : "transparent",
                      }}
                    >
                      <i className="bi bi-shield-check me-2"></i>Protection
                    </button>
                  </li>
                </ul>

                <div className="tab-content">
                  {activeTab === "overview" && (
                    <div className="tab-content-inner">
                      <div className="row">
                        <div className="col-md-6">
                          <h5>
                            <i className="bi bi-people me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                            Vulnerable Groups
                          </h5>
                          <div className="vulnerable-groups">
                            {currentPollutant && currentPollutant.affectedGroups.map((group, index) => (
                              <span
                                key={index}
                                className="group-badge"
                                style={{
                                  background: `linear-gradient(135deg, ${currentPollutant.color + "20"}, ${currentPollutant.color + "10"})`,
                                  color: currentPollutant.color,
                                }}
                              >
                                <i className="bi bi-person-exclamation me-1"></i>
                                {group}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="col-md-6">
                          <h5>
                            <i className="bi bi-globe me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                            International Standards
                          </h5>
                          <div className="standards-comparison">
                            {currentPollutant && ["us", "eu", "china"].map((region, index) => (
                              <div key={region} className="standard-item">
                                <span className="country">
                                  {region === "us" ? "United States" : region === "eu" ? "European Union" : "China"}
                                </span>
                                <span className="value" style={{ color: currentPollutant.color }}>
                                  {currentPollutant.regulations[region]}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "health" && (
                    <div className="tab-content-inner">
                      <div className="row">
                        <div className="col-md-6">
                          <div className="health-section">
                            <h5>
                              <i className="bi bi-clock-history me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                              Short-term Effects
                            </h5>
                            <ul className="health-effects-list">
                              {currentPollutant && currentPollutant.healthEffects.short.map((effect, index) => (
                                <li key={index} className="health-item">
                                  <i className="bi bi-exclamation-triangle text-warning me-2"></i>
                                  {effect}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <div className="col-md-6">
                          <div className="health-section">
                            <h5>
                              <i className="bi bi-calendar-month me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                              Long-term Effects
                            </h5>
                            <ul className="health-effects-list">
                              {currentPollutant && currentPollutant.healthEffects.long.map((effect, index) => (
                                <li key={index} className="health-item severe">
                                  <i className="bi bi-exclamation-octagon text-danger me-2"></i>
                                  {effect}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div
                        className="alert alert-warning mt-4"
                        style={{
                          borderLeft: `4px solid ${currentPollutant ? currentPollutant.color : undefined}`,
                          background: `linear-gradient(135deg, #ffffff, ${currentPollutant ? currentPollutant.color + "05" : "#ffffff"})`,
                        }}
                      >
                        <i className="bi bi-exclamation-triangle-fill me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                        <strong>Medical Advisory:</strong> If you experience symptoms like difficulty breathing, chest pain, or severe coughing, seek medical attention immediately.
                      </div>
                    </div>
                  )}

                  {activeTab === "sources" && (
                    <div className="tab-content-inner">
                      <h5>
                        <i className="bi bi-diagram-3 me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                        Primary Sources
                      </h5>
                      <div className="sources-grid">
                        {currentPollutant && currentPollutant.sources.map((source, index) => (
                          <div key={index} className="source-card">
                            <div className="source-icon" style={{ color: currentPollutant.color }}>
                              <i className="bi bi-cloud-haze"></i>
                            </div>
                            <div className="source-text">{source}</div>
                          </div>
                        ))}
                      </div>

                      <div className="contribution-chart mt-4">
                        <h6>Source Contribution Analysis</h6>
                        <div className="contribution-bars">
                          {[
                            { name: "Transportation", value: 45 },
                            { name: "Industry", value: 30 },
                            { name: "Natural", value: 15 },
                            { name: "Other", value: 10 },
                          ].map((item, index) => (
                            <div key={index} className="contribution-item">
                              <span>{item.name}</span>
                              <div className="bar-container">
                                <div
                                  className="bar"
                                  style={{
                                    width: `${item.value}%`,
                                    backgroundColor: currentPollutant ? currentPollutant.color : undefined,
                                    boxShadow: `0 0 10px ${currentPollutant ? currentPollutant.color + "50" : "rgba(0,0,0,0.1)"}`,
                                  }}
                                ></div>
                              </div>
                              <span>{item.value}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "protection" && (
                    <div className="tab-content-inner">
                      <h5>
                        <i className="bi bi-shield-check me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                        Protection Measures
                      </h5>
                      <ul className="protection-list">
                        {currentPollutant && currentPollutant.protection.map((item, index) => (
                          <li key={index}>
                            <i className="bi bi-check-circle" style={{ color: currentPollutant.color }} me-2></i>
                            {item}
                          </li>
                        ))}
                      </ul>

                      <div
                        className="alert alert-info mt-4"
                        style={{
                          borderLeft: `4px solid ${currentPollutant ? currentPollutant.color : undefined}`,
                          background: `linear-gradient(135deg, #ffffff, ${currentPollutant ? currentPollutant.color + "05" : "#ffffff"})`,
                        }}
                      >
                        <i className="bi bi-info-circle-fill me-2" style={{ color: currentPollutant ? currentPollutant.color : undefined }}></i>
                        <strong>Safety Tip:</strong> Monitor local air quality forecasts and plan outdoor activities accordingly.
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div
            className="pollutant-modal-footer"
            style={{
              background: `linear-gradient(135deg, #ffffff, ${currentPollutant ? currentPollutant.color + "05" : "#ffffff"})`,
              borderTop: `1px solid ${currentPollutant ? currentPollutant.color + "20" : "#e5e7eb"}`,
            }}
          >
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={closeModal}
              style={{
                borderColor: currentPollutant ? currentPollutant.color : undefined,
                color: currentPollutant ? currentPollutant.color : undefined,
              }}
            >
              <i className="bi bi-x-circle me-2"></i>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => showNotification("Alert set successfully", "success")}
              style={{
                background: `linear-gradient(135deg, ${currentPollutant ? currentPollutant.color : "#3b82f6"}, ${currentPollutant ? currentPollutant.color + "dd" : "#2563eb"})`,
                border: "none",
              }}
            >
              <i className="bi bi-bell me-2"></i>
              Set Alert
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  };

  // Notification component
  const Notification = () => {
    if (!notification) return null;

    return (
      <div className={`notification ${notification.type}`}>
        <i
          className={`bi ${
            notification.type === "success"
              ? "bi-check-circle"
              : notification.type === "warning"
                ? "bi-exclamation-triangle"
                : notification.type === "error"
                  ? "bi-x-circle"
                  : "bi-info-circle"
          } me-2`}
        ></i>
        {notification.message}
      </div>
    );
  };

  // Back to Top Button Component
  const BackToTopButton = () => {
    if (!showBackToTop) return null;

    return (
      <button
        className="back-to-top"
        onClick={() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
          showNotification("Scrolled to top", "info");
        }}
        aria-label="Back to top"
      >
        <i className="bi bi-arrow-up"></i>
      </button>
    );
  };

  // AQI Pulse Effect Component
  const AQIPulseEffect = () => {
    if (!pulseAnimation) return null;

    return (
      <div className="aqi-pulse-effect">
        <div className="pulse-ring"></div>
        <div className="pulse-ring"></div>
        <div className="pulse-ring"></div>
      </div>
    );
  };

  // Handle mouse movement for parallax effect
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleViewDashboard = useCallback(() => {
    const aqiSection = document.getElementById("aqi");
    if (aqiSection) {
      aqiSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleLearnMore = useCallback(() => {
    const advisorySection = document.getElementById("advisory");
    if (advisorySection) {
      advisorySection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen(!isSidebarOpen);
  }, [isSidebarOpen]);

  const toggleTheme = useCallback(() => {
    const newTheme = themeMode === "dark" ? "light" : "dark";
    setThemeMode(newTheme);
    showNotification(`Theme changed to ${newTheme} mode`);
  }, [themeMode]);

  const toggleUserSetting = useCallback((setting) => {
    setUserSettings((prev) => ({ ...prev, [setting]: !prev[setting] }));
    showNotification(`${setting.replace(/([A-Z])/g, " $1")} ${!userSettings[setting] ? "enabled" : "disabled"}`);
  }, [userSettings]);

  const showPollutantDetails = useCallback((pollutant) => {
    setCurrentPollutant(pollutant);
    setModalOpen(true);
    setModalClosing(false);
    setActiveTab("overview");
  }, []);

  // Page load animation
  useEffect(() => {
    setTimeout(() => setPageLoaded(true), 100);
  }, []);

  // Typing animation
  useEffect(() => {
    if (currentCharIndex < fullText.length) {
      const timer = setTimeout(() => {
        setTypedText(fullText.substring(0, currentCharIndex + 1));
        setCurrentCharIndex(currentCharIndex + 1);
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [currentCharIndex]);

  // Enhanced scroll handling for navbar
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setScrolled(currentScrollY > 30);
      setShowBackToTop(currentScrollY > 500);

      if (navbarRef.current) {
        if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
          navbarRef.current.style.transform = "translateY(-100%)";
        } else {
          navbarRef.current.style.transform = "translateY(0)";
        }
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Intersection Observer for scroll animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisibleSections((prev) => new Set(prev).add(entry.target.id));
          }
        });
      },
      { threshold: 0.1 },
    );

    const sections = [heroRef, aqiRef, pollutantsRef, metricsRef, chartRef, riskRef, advisoryRef, footerRef];
    sections.forEach((ref) => {
      if (ref.current) observer.observe(ref.current);
    });

    return () => {
      sections.forEach((ref) => {
        if (ref.current) observer.unobserve(ref.current);
      });
    };
  }, []);

  // Animate AQI value on mount or when it changes
  useEffect(() => {
    const duration = 2500;
    const steps = 80;
    const increment = aqiValue / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= aqiValue) {
        setAnimatedValue(aqiValue);
        clearInterval(timer);
      } else {
        setAnimatedValue(Math.round(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [aqiValue]);

  // Auto refresh data
  useEffect(() => {
    if (userSettings.autoRefresh) {
      const interval = setInterval(() => {
        setLastRefreshTime(new Date());
        showNotification("Data refreshed", "success");
        setPulseAnimation(true);
        setTimeout(() => setPulseAnimation(false), 2000);
        
        const cityName = selectedLocation.split(',')[0].trim();
        fetchAirQualityData(cityName);
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [userSettings.autoRefresh, selectedLocation, fetchAirQualityData]);

  // Generate floating shapes for background
  const shapes = Array.from({ length: 8 }, (_, i) => (
    <div
      key={i}
      className="floating-shape"
      style={{
        width: `${Math.random() * 200 + 50}px`,
        height: `${Math.random() * 200 + 50}px`,
        left: `${Math.random() * 100}%`,
        animationDelay: `${Math.random() * 20}s`,
        animationDuration: `${20 + Math.random() * 10}s`,
      }}
    />
  ));

  const styles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
    
    :root {
      --primary-blue: #1E40AF;
      --primary-blue-light: #3B82F6;
      --secondary-teal: #14B8A6;
      --accent-cyan: #06B6D4;
      --aqi-good: #10B981;
      --aqi-moderate: #F59E0B;
      --aqi-poor: #FB923C;
      --aqi-severe: #EF4444;
      --bg-main: #F8FAFC;
      --bg-card: #FFFFFF;
      --bg-soft: #E2E8F0;
      --border-light: #E5E7EB;
      --text-primary: #1E293B;
      --text-secondary: #64748B;
      --text-muted: #94A3B8;
      --gradient-primary: linear-gradient(135deg, #1E40AF, #3B82F6);
      --gradient-hero: linear-gradient(135deg, #3B82F6, #06B6D4, #10B981);
      --gradient-aqi: linear-gradient(90deg, #10B981, #F59E0B, #FB923C, #EF4444);
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: linear-gradient(135deg, var(--bg-main) 0%, var(--bg-soft) 100%);
      min-height: 100vh;
      position: relative;
      overflow-x: hidden;
      color: var(--text-primary);
    }

    .page-loader {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, var(--bg-main) 0%, var(--bg-soft) 100%);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: opacity 1s ease-out, visibility 1s ease-out;
      pointer-events: auto;
    }

    .page-loader.hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    .loader-content {
      text-align: center;
      color: var(--text-primary);
    }

    .loader-logo {
      width: 80px;
      height: 80px;
      background: rgba(59, 130, 246, 0.2);
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40px;
      margin: 0 auto 1rem;
      animation: loaderPulse 1.5s ease-in-out infinite;
    }

    @keyframes loaderPulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.1); opacity: 0.8; }
    }

    .animated-bg {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: -1;
      overflow: hidden;
    }

    .floating-shape {
      position: absolute;
      border-radius: 50%;
      background: rgba(59, 130, 246, 0.05);
      animation: floatShape 20s infinite ease-in-out;
    }

    @keyframes floatShape {
      0%, 100% { transform: translateY(100vh) rotate(0deg); opacity: 0; }
      10% { opacity: 0.4; }
      90% { opacity: 0.4; }
      100% { transform: translateY(-100vh) rotate(720deg); opacity: 0; }
    }

    .navbar-custom {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.2);
      transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
      position: fixed;
      width: 100%;
      top: 0;
      z-index: 1000;
      padding: 1rem 0;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
      transform: translateY(0);
    }

    .navbar-custom::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--gradient-hero);
      animation: gradientMove 3s ease-in-out infinite;
    }

    @keyframes gradientMove {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }

    .navbar-custom.scrolled {
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(25px);
      -webkit-backdrop-filter: blur(25px);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.12);
      padding: 0.75rem 0;
    }

    .navbar-brand {
      font-weight: 800;
      font-size: 1.5rem;
      color: var(--primary-blue);
      text-decoration: none;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      animation: slideInLeft 1s ease-out;
      transition: all 0.3s ease;
      position: relative;
    }

    .navbar-brand::after {
      content: '';
      position: absolute;
      bottom: -5px;
      left: 0;
      width: 0;
      height: 2px;
      background: var(--gradient-primary);
      transition: width 0.3s ease;
    }

    .navbar-brand:hover::after {
      width: 100%;
    }

    .navbar-brand:hover {
      transform: scale(1.02);
    }

    @keyframes slideInLeft {
      from { opacity: 0; transform: translateX(-50px); }
      to { opacity: 1; transform: translateX(0); }
    }

    .logo-icon {
      width: 38px;
      height: 38px;
      background: var(--gradient-primary);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 20px;
      animation: logoFloat 3s ease-in-out infinite;
      box-shadow: 0 4px 15px rgba(59, 130, 246, 0.4);
      transition: all 0.3s ease;
    }

    .navbar-brand:hover .logo-icon {
      box-shadow: 0 6px 20px rgba(59, 130, 246, 0.6);
      transform: scale(1.08);
    }

    @keyframes logoFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-5px); }
    }

    .enhanced-location-selector {
      position: relative;
      z-index: 100;
    }

    .location-selector-trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 320px;
      padding: 14px 16px;
      background: linear-gradient(135deg, #ffffff, #f8fafc);
      border: 2px solid var(--primary-blue-light);
      border-radius: 16px;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 4px 20px rgba(59, 130, 246, 0.15);
    }

    .location-selector-trigger:hover {
      border-color: var(--primary-blue);
      box-shadow: 0 8px 25px rgba(59, 130, 246, 0.25);
      transform: translateY(-2px);
    }

    .location-selector-trigger.active {
      border-color: var(--primary-blue);
      box-shadow: 0 8px 25px rgba(59, 130, 246, 0.25);
    }

    .location-selector-trigger:focus {
      outline: none;
      box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
    }

    .location-display {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .location-icon {
      font-size: 1.4rem;
      color: var(--primary-blue-light);
    }

    .location-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .selected-location {
      font-weight: 700;
      font-size: 1rem;
      color: var(--text-primary);
    }

    .location-details {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.75rem;
      color: var(--text-secondary);
    }

    .weather-info {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .aqi-preview {
      font-weight: 600;
    }

    .location-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .aqi-badge {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      background: rgba(59, 130, 246, 0.1);
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: 12px;
      transition: all 0.3s ease;
    }

    .location-selector-trigger:hover .aqi-badge {
      background: rgba(59, 130, 246, 0.15);
      border-color: rgba(59, 130, 246, 0.5);
    }

    .aqi-value {
      font-size: 1rem;
      font-weight: 700;
      color: var(--primary-blue-light);
      line-height: 1;
    }

    .aqi-label {
      font-size: 0.6rem;
      color: var(--primary-blue-light);
      font-weight: 600;
      text-transform: uppercase;
    }

    .dropdown-arrow {
      font-size: 1.2rem;
      color: var(--text-secondary);
      transition: transform 0.3s ease;
    }

    .location-selector-trigger.active .dropdown-arrow {
      transform: rotate(180deg);
    }

    .location-dropdown {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      width: 100%;
      max-height: 400px;
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
      overflow: hidden;
      z-index: 1000;
      animation: dropdownSlideDown 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }

    @keyframes dropdownSlideDown {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .dropdown-header {
      padding: 16px;
      border-bottom: 1px solid var(--border-light);
      background: linear-gradient(135deg, #f8fafc, #ffffff);
    }

    .search-container {
      position: relative;
      margin-bottom: 12px;
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-secondary);
    }

    .location-search {
      width: 100%;
      padding: 10px 12px 10px 40px;
      border: 2px solid var(--border-light);
      border-radius: 10px;
      font-size: 0.9rem;
      transition: all 0.3s ease;
    }

    .location-search:focus {
      outline: none;
      border-color: var(--primary-blue-light);
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    .current-location-btn {
      width: 100%;
      padding: 10px;
      background: linear-gradient(135deg, var(--primary-blue-light), var(--primary-blue));
      color: white;
      border: none;
      border-radius: 10px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .current-location-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
    }

    .current-location-btn:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }

    .dropdown-content {
      overflow-y: auto;
      max-height: 300px;
    }

    .location-section {
      padding: 12px 0;
    }

    .section-header {
      padding: 8px 16px;
      font-weight: 700;
      font-size: 0.85rem;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: flex;
      align-items: center;
    }

    .location-list {
      margin-top: 4px;
    }

    .location-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .location-item:hover {
      background: rgba(59, 130, 246, 0.05);
    }

    .location-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .location-name {
      font-weight: 600;
      color: var(--text-primary);
    }

    .location-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    .location-aqi {
      font-weight: 600;
    }

    .location-weather {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .favorite-btn {
      background: none;
      border: none;
      color: var(--text-secondary);
      cursor: pointer;
      padding: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }

    .favorite-btn:hover {
      color: var(--primary-blue-light);
      transform: scale(1.1);
    }

    .add-location-btn {
      width: calc(100% - 32px);
      margin: 0 16px;
      padding: 12px;
      background: transparent;
      border: 2px dashed var(--border-light);
      border-radius: 10px;
      color: var(--text-secondary);
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .add-location-btn:hover {
      border-color: var(--primary-blue-light);
      color: var(--primary-blue-light);
      background: rgba(59, 130, 246, 0.05);
    }

    .custom-location-form {
      padding: 0 16px 16px;
    }

    .custom-location-input {
      width: 100%;
      padding: 10px 12px;
      border: 2px solid var(--border-light);
      border-radius: 10px;
      font-size: 0.9rem;
      margin-bottom: 12px;
    }

    .custom-location-input:focus {
      outline: none;
      border-color: var(--primary-blue-light);
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    .form-actions {
      display: flex;
      gap: 8px;
    }

    .control-buttons {
      display: flex;
      gap: 0.75rem;
      margin-left: auto;
    }

    .control-btn {
      width: 44px;
      height: 44px;
      border-radius: 14px;
      border: 1px solid rgba(0, 0, 0, 0.1);
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(15px);
      -webkit-backdrop-filter: blur(15px);
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      position: relative;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
    }

    .control-btn::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      background: radial-gradient(circle, rgba(59, 130, 246, 0.3), transparent);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      transition: width 0.4s ease, height 0.4s ease;
    }

    .control-btn:hover {
      background: rgba(255, 255, 255, 0.9);
      border-color: var(--primary-blue-light);
      transform: translateY(-3px);
      box-shadow: 0 12px 24px rgba(59, 130, 246, 0.25);
    }

    .control-btn:hover::before {
      width: 100px;
      height: 100px;
    }

    .control-btn:active {
      transform: translateY(-1px);
    }

    .notification-bell {
      position: relative;
    }

    .notification-badge {
      position: absolute;
      top: -5px;
      right: -5px;
      width: 18px;
      height: 18px;
      background: var(--aqi-severe);
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.6rem;
      font-weight: 700;
      animation: pulse 2s infinite;
      z-index: 1;
    }

    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
      70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
      100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
    }

    .last-refreshed {
      font-size: 0.75rem;
      color: var(--text-secondary);
      margin-top: 0.25rem;
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .refresh-icon {
      font-size: 0.8rem;
      animation: spin 2s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .back-to-top {
      position: fixed;
      bottom: 30px;
      right: 30px;
      width: 50px;
      height: 50px;
      background: var(--gradient-primary);
      color: white;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
      transition: all 0.3s ease;
      z-index: 999;
      animation: backToTopFadeIn 0.5s ease-out;
    }

    @keyframes backToTopFadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .back-to-top:hover {
      transform: translateY(-5px);
      box-shadow: 0 12px 30px rgba(59, 130, 246, 0.6);
    }

    .aqi-pulse-effect {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 200px;
      height: 200px;
      pointer-events: none;
    }

    .pulse-ring {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      border: 3px solid rgba(59, 130, 246, 0.7);
      border-radius: 50%;
      animation: pulseRing 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
    }

    .pulse-ring:nth-child(2) {
      animation-delay: 0.5s;
    }

    .pulse-ring:nth-child(3) {
      animation-delay: 1s;
    }

    @keyframes pulseRing {
      0% { transform: scale(0.8); opacity: 1; }
      100% { transform: scale(1.4); opacity: 0; }
    }

    .hero-section {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      padding: 6rem 0 4rem;
      opacity: 0;
      animation: heroReveal 1.5s ease-out 0.5s forwards;
    }

    @keyframes heroReveal {
      from { opacity: 0; transform: translateY(30px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .hero-content {
      text-align: center;
      color: var(--text-secondary);
      z-index: 2;
      position: relative;
    }

    .hero-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8rem;
      align-items: center;
      text-align: left;
    }

    .hero-text-side {
      flex: 1;
    }

    .hero-text-side .typing-text {
      text-align: left;
      font-size: 3.5rem;
    }

    .hero-text-side .lead {
      text-align: left;
      font-size: 1.2rem;
      margin-bottom: 2rem;
    }

    .hero-text-side .d-flex {
      justify-content: flex-start;
    }

    .hero-video-side {
      flex: 1;
      width: 100%;
      overflow: hidden;
    }

    @media (max-width: 992px) {
      .hero-grid {
        grid-template-columns: 1fr;
        gap: 2rem;
        text-align: center;
      }

      .hero-text-side .typing-text {
        text-align: center;
        font-size: 2.5rem;
      }

      .hero-text-side .lead {
        text-align: center;
      }

      .hero-text-side .d-flex {
        justify-content: center;
      }
    }

    .typing-text {
      font-size: 3.5rem;
      font-weight: 900;
      margin-bottom: 1.5rem;
      background: var(--gradient-hero);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      min-height: 4rem;
      filter: drop-shadow(0 0 20px rgba(59, 130, 246, 0.3));
    }

    .typing-cursor {
      display: inline-block;
      width: 3px;
      height: 3.5rem;
      background: var(--text-secondary);
      animation: blink 1s infinite;
      vertical-align: text-bottom;
      margin-left: 2px;
    }

    @keyframes blink {
      0%, 50% { opacity: 1; }
      51%, 100% { opacity: 0; }
    }

    .hero-video-wrapper {
      margin-top: 0;
      display: flex;
      justify-content: center;
      z-index: 2;
      width: 100%;
    }

    .hero-video {
      position: relative;
      width: 100%;
      height: 480px;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(59, 130, 246, 0.25);
      border: 6px solid rgba(59, 130, 246, 0.1);
      background: linear-gradient(135deg, rgba(59,130,246,0.04), rgba(30,58,138,0.02));
      transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
    }

    .hero-video::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgba(59, 130, 246, 0.08);
      pointer-events: none;
    }

    .hero-video video {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
      opacity: 0.96;
      filter: contrast(0.98) saturate(0.95);
      object-fit: cover;
    }

    .hero-video:hover {
      transform: translateY(-8px) scale(1.02);
      box-shadow: 0 30px 80px rgba(59, 130, 246, 0.35);
      border-color: rgba(59, 130, 246, 0.2);
    }

    @media (max-width: 992px) {
      .hero-video { height: 360px; }
    }

    @media (max-width: 576px) {
      .hero-video { display: none; }
    }

    .main-container {
      position: relative;
      z-index: 1;
      background: white;
      border-radius: 40px 40px 0 0;
      margin-top: -40px;
      padding-top: 4rem;
      padding-bottom: 3rem;
      opacity: 0;
      animation: contentReveal 1s ease-out 1s forwards;
      box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.05);
    }

    @keyframes contentReveal {
      to { opacity: 1; }
    }

    .content-section {
      margin-bottom: 5rem;
      padding: 2rem 0;
      position: relative;
    }

    .content-section h2 {
      font-size: 2.5rem;
      font-weight: 800;
      color: var(--text-primary);
      margin-bottom: 3rem;
      background: linear-gradient(135deg, var(--text-primary), var(--primary-blue-light));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      position: relative;
      padding-bottom: 1rem;
    }

    .content-section h2::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 60px;
      height: 4px;
      background: var(--gradient-primary);
      border-radius: 2px;
    }

    .section-animate {
      opacity: 0;
      transform: translateY(50px);
      transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .section-animate.visible {
      opacity: 1;
      transform: translateY(0);
    }

    .aqi-overview {
      background: ${aqiStatus.bg};
      border-radius: 32px;
      padding: 3rem;
      text-align: center;
      box-shadow: ${aqiStatus.shadow};
      position: relative;
      overflow: hidden;
      animation: aqiFloat 4s ease-in-out infinite;
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      gap: 3rem;
    }

    @media (max-width: 768px) {
      .aqi-overview {
        grid-template-columns: 1fr;
        padding: 2rem;
      }
    }

    @keyframes aqiFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }

    .aqi-overview::before {
      content: '';
      position: absolute;
      top: -50%;
      right: -50%;
      width: 200%;
      height: 200%;
      background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%);
      animation: breathe 4s ease-in-out infinite;
    }

    @keyframes breathe {
      0%, 100% { transform: scale(1) rotate(0deg); }
      50% { transform: scale(1.1) rotate(180deg); }
    }

    .aqi-value-large {
      font-size: 8rem;
      font-weight: 900;
      background: ${aqiStatus.gradient};
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin: 1rem 0;
      position: relative;
      z-index: 1;
      animation: aqiGlow 2s ease-in-out infinite;
    }

    @keyframes aqiGlow {
      0%, 100% { filter: brightness(1) drop-shadow(0 0 20px rgba(0,0,0,0.1)); }
      50% { filter: brightness(1.1) drop-shadow(0 0 30px rgba(0,0,0,0.2)); }
    }

    .aqi-status-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 2rem;
      background: ${aqiStatus.gradient};
      color: white;
      border-radius: 50px;
      font-weight: 700;
      font-size: 1.25rem;
      box-shadow: ${aqiStatus.shadow};
      position: relative;
      z-index: 1;
      animation: statusMorph 3s ease-in-out infinite;
    }

    @keyframes statusMorph {
      0%, 100% { border-radius: 50px; }
      50% { border-radius: 30px; }
    }

    .aqi-circular-indicator {
      width: 200px;
      height: 200px;
      margin: 2rem auto;
      position: relative;
      transition: transform 0.3s ease;
    }

    .aqi-circular-indicator:hover {
      transform: rotate(5deg);
    }

    .pollutant-card {
      background: white;
      border-radius: 20px;
      padding: 1.5rem;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
      transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      border: 2px solid transparent;
      position: relative;
      overflow: hidden;
      opacity: 0;
      transform: translateY(30px) scale(0.9);
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      cursor: default;
    }

    .pollutant-card.animate {
      animation: slideUpStagger 0.6s ease-out forwards;
    }

    @keyframes slideUpStagger {
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .pollutant-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(135deg, transparent, rgba(59, 130, 246, 0.08));
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .pollutant-card:hover {
      transform: translateY(-8px) scale(1.02);
      box-shadow: 0 14px 30px rgba(59, 130, 246, 0.18);
      border-color: rgba(59, 130, 246, 0.6);
      background: linear-gradient(135deg, #ffffff, #f6fbff);
    }

    .pollutant-card:hover::before {
      opacity: 1;
    }

    .pollutant-icon {
      font-size: 2.5rem;
      margin-bottom: 1rem;
      display: block;
      animation: iconFloat 3s ease-in-out infinite;
      animation-delay: var(--delay);
    }

    @keyframes iconFloat {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      25% { transform: translateY(-5px) rotate(-5deg); }
      75% { transform: translateY(5px) rotate(5deg); }
    }

    .pollutant-card h5 {
      font-weight: 700;
      color: var(--text-primary);
      margin: 1rem 0 0.5rem;
      font-size: 1.1rem;
    }

    .pollutant-value {
      font-size: 1.8rem;
      font-weight: 700;
      margin: 0.5rem 0;
      color: var(--text-primary);
    }

    .pollutant-unit {
      font-size: 0.9rem;
      color: var(--text-secondary);
      margin-bottom: 1rem;
    }

    .pollutant-status {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 1rem;
    }

    .pollutant-status.good {
      background: #d1fae5;
      color: var(--aqi-good);
    }

    .pollutant-status.moderate {
      background: #fef3c7;
      color: var(--aqi-moderate);
    }

    .pollutant-status.poor {
      background: #ffedd5;
      color: var(--aqi-poor);
    }

    .pollutant-details-btn {
      margin-top: auto;
      padding: 0.5rem 1rem;
      background: var(--gradient-primary);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s;
      opacity: 1;
      transform: translateY(0);
      font-weight: 500;
    }

    .pollutant-card:hover .pollutant-details-btn {
      opacity: 1;
      transform: translateY(0);
    }

    .pollutant-details-btn:hover {
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(37, 99, 235, 0.3);
    }

    .metric-card {
      background: linear-gradient(135deg, #ffffff, #f8fbff);
      border-radius: 16px;
      padding: 1.5rem;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
      transition: all 0.3s ease;
      position: relative;
      overflow: hidden;
      animation: metricFloat 5s ease-in-out infinite;
      animation-delay: var(--delay);
      border: 1px solid var(--primary-blue-light);
      min-height: 150px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    @keyframes metricFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-8px); }
    }

    .metric-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: radial-gradient(circle at center, rgba(59, 130, 246, 0.15), transparent);
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .metric-card:hover {
      transform: translateY(-15px) scale(1.02);
      box-shadow: 0 20px 40px rgba(59, 130, 246, 0.2);
      border-color: var(--primary-blue-light);
    }

    .metric-card:hover::before {
      opacity: 1;
    }

    .metric-card:hover .metric-icon {
      transform: scale(1.1) rotate(5deg);
    }

    .metric-icon {
      font-size: 2rem;
      color: var(--metric-color);
      transition: transform 0.3s ease;
      margin-bottom: 0.5rem;
    }

    .metric-card h5 {
      font-weight: 600;
      color: var(--text-primary);
      font-size: 0.95rem;
      margin: 0.5rem 0;
    }

    .odometer-number {
      font-size: 2rem;
      font-weight: 700;
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
      display: inline-block;
      min-width: 60px;
    }

    .chart-container {
      background: linear-gradient(135deg, #ffffff, #f8fbff);
      border-radius: 20px;
      padding: 2rem;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
      height: 400px;
      position: relative;
      overflow: hidden;
      border: 1px solid var(--primary-blue-light);
    }

    .chart-title {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: 1.5rem;
    }

    .chart-container::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.02), transparent);
      pointer-events: none;
    }

    .time-selector {
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
      position: relative;
      z-index: 1;
    }

    .time-btn {
      padding: 0.75rem 1.5rem;
      background: var(--bg-soft);
      border: none;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      font-weight: 500;
      position: relative;
      overflow: hidden;
    }

    .time-btn::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      background: linear-gradient(135deg, #667eea, #764ba2);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      transition: width 0.5s ease, height 0.5s ease;
    }

    .time-btn.active {
      background: var(--gradient-primary);
      color: white;
      box-shadow: 0 10px 20px rgba(59, 130, 246, 0.4);
    }

    .time-btn:hover:not(.active) {
      background: var(--bg-soft);
      transform: translateY(-2px);
    }

    .risk-card {
      background: linear-gradient(135deg, #ffffff, #f8fbff);
      border-radius: 24px;
      padding: 2rem;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
      text-align: center;
      border: 1px solid var(--primary-blue-light);
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .risk-card h3 {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: 1.5rem;
    }

    .gauge-container {
      position: relative;
      display: inline-block;
      margin: 2rem 0;
    }

    .gauge-svg {
      transform: rotate(-90deg);
    }

    .gauge-text {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-align: center;
    }

    .gauge-value {
      font-size: 1.5rem;
      font-weight: 700;
      color: ${healthAdvisory.color};
      animation: gaugePulse 2s ease-in-out infinite;
    }

    @keyframes gaugePulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }

    .risk-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: ${healthAdvisory.color};
      color: white;
      border-radius: 50px;
      font-weight: 600;
      font-size: 1.1rem;
      box-shadow: 0 10px 20px rgba(0,0,0,0.1);
      animation: heartbeat 2s infinite;
    }

    @keyframes heartbeat {
      0%, 100% { transform: scale(1); }
      10%, 30% { transform: scale(1.1); }
      20% { transform: scale(1); }
    }

    .risk-icon {
      animation: breathe 3s ease-in-out infinite;
    }

    .advisory-card {
      background: linear-gradient(135deg, #ffffff, #f8fbff);
      border-radius: 16px;
      padding: 1.5rem;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
      margin-bottom: 1.5rem;
      border-left: 5px solid ${healthAdvisory.color};
      border: 1px solid var(--bg-soft);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      opacity: 0;
      transform: translateX(-30px);
    }

    .advisory-card.animate {
      animation: slideInReveal 0.6s ease-out forwards;
    }

    @keyframes slideInReveal {
      to { opacity: 1; transform: translateX(0); }
    }

    .advisory-card:hover {
      transform: translateX(10px) scale(1.02);
      box-shadow: 0 15px 35px rgba(59, 130, 246, 0.15);
      border-color: var(--primary-blue-light);
    }

    .advisory-icon {
      font-size: 2rem;
      color: ${healthAdvisory.color};
      animation: iconRotate 4s linear infinite;
    }

    .advisory-text {
      opacity: 0;
      transform: translateY(10px);
      animation: textReveal 0.5s ease-out 0.3s forwards;
    }

    @keyframes textReveal {
      to { opacity: 1; transform: translateY(0); }
    }

    .settings-sidebar {
      position: fixed;
      top: 0;
      right: -400px;
      width: 380px;
      height: 100vh;
      background: linear-gradient(135deg, #ffffff 0%, #f8fbff 100%);
      box-shadow: -5px 0 30px rgba(0, 0, 0, 0.1);
      z-index: 9999;
      transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
      overflow-y: auto;
    }

    .settings-sidebar.open {
      transform: translateX(-400px);
    }

    .sidebar-header {
      padding: 1.5rem;
      border-bottom: 1px solid var(--border-light);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: var(--gradient-primary);
      color: white;
    }

    .close-btn {
      background: none;
      border: none;
      color: white;
      font-size: 1.5rem;
      cursor: pointer;
      transition: transform 0.2s;
    }

    .close-btn:hover {
      transform: scale(1.1);
    }

    .sidebar-content {
      padding: 1.5rem;
    }

    .settings-section {
      margin-bottom: 2rem;
    }

    .settings-section h5 {
      color: var(--text-primary);
      margin-bottom: 1rem;
      font-weight: 600;
    }

    .setting-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 0;
      border-bottom: 1px solid #f1f1f1;
    }

    .setting-item:last-child {
      border-bottom: none;
    }

    .theme-toggle {
      width: 60px;
      height: 30px;
      border-radius: 15px;
      border: none;
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      cursor: pointer;
      font-size: 1.2rem;
      transition: all 0.3s;
    }

    .theme-toggle.dark {
      background: linear-gradient(135deg, var(--dark-bg-card), var(--dark-bg-main));
    }

    .theme-toggle.light {
      background: linear-gradient(135deg, #fbbf24, #f59e0b);
    }

    .toggle-switch {
      position: relative;
      display: inline-block;
      width: 50px;
      height: 24px;
    }

    .toggle-switch input {
      opacity: 0;
      width: 0;
      height: 0;
    }

    .toggle-slider {
      position: absolute;
      cursor: pointer;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: #ccc;
      transition: .4s;
      border-radius: 24px;
    }

    .toggle-slider:before {
      position: absolute;
      content: "";
      height: 16px;
      width: 16px;
      left: 4px;
      bottom: 4px;
      background-color: white;
      transition: .4s;
      border-radius: 50%;
    }

    input:checked + .toggle-slider {
      background: linear-gradient(135deg, #3b82f6, #2563eb);
    }

    input:checked + .toggle-slider:before {
      transform: translateX(26px);
    }

    .language-select {
      padding: 0.6rem 0.8rem;
      border: 2px solid var(--primary-blue-light);
      border-radius: 10px;
      background: white;
      color: var(--text-primary);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      min-width: 130px;
      font-size: 0.95rem;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
      appearance: none;
      background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='2'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
      background-repeat: no-repeat;
      background-position: right 0.5rem center;
      background-size: 1.5em 1.5em;
      padding-right: 2.5rem;
      pointer-events: auto;
      position: relative;
      z-index: 10;
    }

    .language-select:hover {
      border-color: var(--primary-blue);
      background-color: #f0f6ff;
      box-shadow: 0 6px 16px rgba(59, 130, 246, 0.25);
    }

    .language-select:focus {
      border-color: var(--primary-blue);
      background-color: #f0f6ff;
      box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
      outline: none;
    }

    .language-select option {
      background: white;
      color: var(--text-primary);
      padding: 0.75rem;
      font-weight: 500;
    }

    .language-select option:checked {
      background: var(--primary-blue-light);
      color: white;
    }

    .data-source {
      display: flex;
      align-items: center;
      padding: 0.5rem 0;
    }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-left: auto;
    }

    .status-dot.active {
      background-color: #10b981;
      box-shadow: 0 0 10px #10b981;
    }

    .pollutant-modal-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.6);
      z-index: 100000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      backdrop-filter: blur(5px);
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.3s ease, visibility 0.3s ease;
    }

    .pollutant-modal-backdrop.open {
      opacity: 1;
      visibility: visible;
    }

    .pollutant-modal-backdrop.closing {
      opacity: 0;
      visibility: hidden;
    }

    .pollutant-modal-content {
      background: white;
      width: 95%;
      max-width: 900px;
      max-height: 90vh;
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.2);
      transform: scale(0.9) translateY(20px);
      opacity: 0;
      transition: transform 0.3s ease, opacity 0.3s ease;
    }

    .pollutant-modal-backdrop.open .pollutant-modal-content {
      transform: scale(1) translateY(0);
      opacity: 1;
    }

    .pollutant-modal-backdrop.closing .pollutant-modal-content {
      transform: scale(0.9) translateY(20px);
      opacity: 0;
    }

    .modal-header {
      padding: 2rem;
      border-bottom: 1px solid var(--border-light);
      position: relative;
      z-index: 1;
      backdrop-filter: blur(10px);
    }

    .pollutant-modal-body {
      padding: 1.5rem;
      overflow-y: auto;
      flex: 1 1 auto;
      position: relative;
      z-index: 1;
    }

    .pollutant-modal-footer {
      flex-shrink: 0;
      padding: 1rem 1.5rem;
      display: flex;
      gap: 0.5rem;
      justify-content: flex-end;
      align-items: center;
      position: relative;
      z-index: 1;
      backdrop-filter: blur(10px);
    }

    .modal-header h3 {
      font-size: 1.8rem;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .modal-header p {
      color: var(--text-secondary);
      margin: 0.5rem 0 0;
      font-size: 0.95rem;
    }

    .pollutant-icon-large {
      font-size: 3rem;
      width: 80px;
      height: 80px;
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s ease;
    }

    .pollutant-icon-large:hover {
      transform: scale(1.05) rotate(5deg);
    }

    .status-card {
      border: 2px solid;
      border-radius: 16px;
      padding: 1.5rem;
      margin-bottom: 2rem;
      position: relative;
      overflow: hidden;
    }

    .status-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7));
      z-index: -1;
    }

    .current-value {
      font-size: 3rem;
      font-weight: 900;
      line-height: 1;
      position: relative;
    }

    .current-unit {
      font-size: 1.2rem;
      color: var(--text-secondary);
      margin-top: 0.5rem;
    }

    .status-indicator {
      display: inline-block;
      padding: 0.5rem 1rem;
      border-radius: 25px;
      font-weight: 600;
      margin-top: 1rem;
      text-transform: capitalize;
      position: relative;
      overflow: hidden;
    }

    .status-indicator::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
      animation: shimmer 2s infinite;
    }

    @keyframes shimmer {
      0% { left: -100%; }
      100% { left: 100%; }
    }

    .progress-container {
      margin-bottom: 1rem;
    }

    .progress {
      height: 12px;
      background-color: var(--bg-soft);
      border-radius: 6px;
      overflow: hidden;
      position: relative;
    }

    .progress-bar {
      height: 100%;
      transition: width 1s ease-in-out;
      border-radius: 6px;
      position: relative;
      overflow: hidden;
    }

    .progress-bar::after {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      right: 0;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
      animation: progressShimmer 2s infinite;
    }

    @keyframes progressShimmer {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(100%); }
    }

    .label {
      font-weight: 600;
      color: #374151;
    }

    .percentage {
      font-weight: 700;
      color: var(--text-primary);
    }

    .standard-label {
      font-size: 0.85rem;
      color: var(--text-secondary);
      display: block;
    }

    .standard-value {
      font-weight: 700;
      color: var(--text-primary);
      font-size: 1rem;
    }

    .trend-value {
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
    }

    .nav-tabs {
      border-bottom: none;
      margin-bottom: 2rem;
      position: relative;
    }

    .nav-tabs::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 2px;
      background: var(--bg-soft);
      z-index: 0;
    }

    .nav-tabs .nav-link {
      color: var(--text-secondary);
      border: none;
      padding: 0.75rem 1.5rem;
      font-weight: 500;
      transition: all 0.3s;
      border-radius: 10px 10px 0 0;
      position: relative;
      z-index: 1;
      background: transparent;
    }

    .nav-tabs .nav-link:hover {
      color: var(--text-primary);
      background: rgba(0, 0, 0, 0.05);
    }

    .nav-tabs .nav-link.active {
      color: white;
      border: none;
      box-shadow: 0 -5px 15px rgba(0, 0, 0, 0.1);
    }

    .tab-content {
      animation: fadeIn 0.5s;
    }

    .tab-content-inner {
      position: relative;
    }

    .vulnerable-groups {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 1rem;
    }

    .group-badge {
      padding: 0.5rem 1rem;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      position: relative;
      overflow: hidden;
      transition: all 0.3s ease;
    }

    .group-badge:hover {
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
    }

    .protection-list {
      list-style: none;
      padding: 0;
      margin-top: 1rem;
    }

    .protection-list li {
      padding: 0.5rem 0;
      color: #374151;
      display: flex;
      align-items: center;
      transition: all 0.3s ease;
    }

    .protection-list li:hover {
      transform: translateX(5px);
    }

    .standards-comparison {
      background: #f8fafc;
      border-radius: 12px;
      padding: 1rem;
      margin-top: 1rem;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .standard-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 0;
      border-bottom: 1px solid #e5e7eb;
      transition: all 0.3s ease;
    }

    .standard-item:last-child {
      border-bottom: none;
    }

    .standard-item:hover {
      background: rgba(0, 0, 0, 0.02);
      padding-left: 0.5rem;
    }

    .country {
      font-weight: 600;
      color: #374151;
    }

    .health-section {
      border-radius: 12px;
      padding: 1.5rem;
      height: 100%;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .health-effects-list {
      list-style: none;
      padding: 0;
      margin-top: 1rem;
    }

    .health-item {
      padding: 0.75rem 0;
      border-bottom: 1px solid #e5e7eb;
      display: flex;
      align-items: flex-start;
      transition: all 0.3s ease;
    }

    .health-item:last-child {
      border-bottom: none;
    }

    .health-item:hover {
      transform: translateX(5px);
    }

    .health-item.severe {
      color: #dc2626;
      font-weight: 500;
    }

    .sources-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }

    .source-card {
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      transition: all 0.3s ease;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .source-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .source-icon {
      font-size: 1.5rem;
      color: #64748b;
      transition: all 0.3s ease;
    }

    .source-card:hover .source-icon {
      transform: scale(1.2) rotate(10deg);
    }

    .source-text {
      font-size: 0.9rem;
      color: #374151;
    }

    .contribution-chart {
      border-radius: 12px;
      padding: 1.5rem;
      margin-top: 1rem;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .contribution-bars {
      margin-top: 1rem;
    }

    .contribution-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1rem;
      transition: all 0.3s ease;
    }

    .contribution-item:hover {
      transform: translateX(5px);
    }

    .contribution-item span:first-child {
      min-width: 100px;
      font-weight: 500;
      color: #374151;
    }

    .bar-container {
      flex: 1;
      height: 20px;
      background: #e5e7eb;
      border-radius: 10px;
      overflow: hidden;
      position: relative;
    }

    .contribution-item span:last-child {
      min-width: 40px;
      font-weight: 600;
      color: #1e293b;
      text-align: right;
    }

    .modal-footer {
      padding: 1.5rem 2rem;
      border-top: 1px solid var(--border-light);
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
    }

    .modal-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 200px;
    }

    .loading-spinner {
      width: 40px;
      height: 40px;
      border: 4px solid #f3f3f3;
      border-top: 4px solid var(--primary-blue-light);
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 1rem;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    @keyframes slideInUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes slideInRight {
      from { opacity: 0; transform: translateX(-20px); }
      to { opacity: 1; transform: translateX(0); }
    }

    @keyframes slideInLeft {
      from { opacity: 0; transform: translateX(20px); }
      to { opacity: 1; transform: translateX(0); }
    }

    .notification {
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 1rem 1.5rem;
      border-radius: 12px;
      color: white;
      z-index: 9997;
      animation: slideInRight 0.3s, fadeOut 0.3s 4.7s;
      display: flex;
      align-items: center;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
    }

    @keyframes slideInRight {
      from { opacity: 0; transform: translateX(100px); }
      to { opacity: 1; transform: translateX(0); }
    }

    @keyframes fadeOut {
      from { opacity: 1; }
      to { opacity: 0; }
    }

    .notification.success {
      background: linear-gradient(135deg, var(--aqi-good), #059669);
    }

    .notification.warning {
      background: linear-gradient(135deg, var(--aqi-moderate), #d97706);
    }

    .notification.error {
      background: linear-gradient(135deg, var(--aqi-severe), #dc2626);
    }

    .notification.info {
      background: var(--gradient-primary);
    }

    footer {
      background: linear-gradient(135deg, var(--text-primary), #1e293b);
      color: white;
      padding: 4rem 0 2rem;
      position: relative;
      overflow: hidden;
      border-top: 1px solid rgba(59, 130, 246, 0.2);
    }

    footer::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--primary-blue-light), transparent);
      animation: gradientMove 3s linear infinite;
    }

    .footer-icon {
      font-size: 2rem;
      margin: 0 1rem;
      animation: floatIcon 3s ease-in-out infinite;
      animation-delay: var(--delay);
      transition: all 0.3s ease;
    }

    @keyframes floatIcon {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }

    .footer-icon:hover {
      transform: scale(1.2) rotate(10deg);
      color: var(--primary-blue-light);
    }

    .theme-dark {
      background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%);
      color: #E2E8F0;
    }

    .theme-dark .main-container {
      background: #1E293B;
      color: #E2E8F0;
    }

    .theme-dark .metric-card,
    .theme-dark .chart-container,
    .theme-dark .risk-card,
    .theme-dark .advisory-card {
      background: #1E293B;
      border: 1px solid #334155;
    }

    .theme-dark .pollutant-card {
      background: #1E293B;
      color: #E2E8F0;
    }

    .theme-dark .navbar-custom {
      background: rgba(30, 41, 59, 0.9);
      color: #E2E8F0;
    }

    .theme-dark .navbar-brand {
      color: var(--primary-blue-light);
    }

    .theme-dark .location-dropdown {
      color: #E2E8F0;
    }

    .theme-dark .location-dropdown option {
      background: #1E293B;
      color: #E2E8F0;
    }

    .theme-dark .control-btn {
      background: rgba(30, 41, 59, 0.7);
      color: #E2E8F0;
      border-color: rgba(148, 163, 184, 0.2);
    }

    .theme-dark .control-btn:hover {
      background: rgba(30, 41, 59, 0.9);
      border-color: var(--primary-blue-light);
    }

    @media (max-width: 768px) {
      .typing-text { font-size: 2rem; }
      .aqi-value-large { font-size: 5rem; }
      .hero-cards { flex-direction: column; align-items: center; }
      .settings-sidebar { width: 100%; right: -100%; }
      .settings-sidebar.open { transform: translateX(-100%); }
      .pollutant-modal-content { width: 95%; max-height: 95vh; }
      .modal-header { padding: 1.5rem; }
      .modal-body { padding: 1.5rem; }
      .modal-footer { padding: 1rem 1.5rem; flex-direction: column; }
      .modal-footer button { width: 100%; }
      .sources-grid { grid-template-columns: 1fr; }
      .vulnerable-groups { flex-direction: column; }
      .location-selector-trigger { width: 100%; max-width: 320px; }
    }

    html { scroll-behavior: smooth; }

    ::-webkit-scrollbar { width: 10px; }
    ::-webkit-scrollbar-track { background: #f1f1f1; }
    ::-webkit-scrollbar-thumb { background: linear-gradient(135deg, #3b82f6, #2563eb); border-radius: 5px; }
    ::-webkit-scrollbar-thumb:hover { background: linear-gradient(135deg, #2563eb, #1d4ed8); }
  `;

  return (
    <>
      <style>{styles}</style>

      {/* Page Loader */}
      <div className={`page-loader ${pageLoaded ? "hidden" : ""}`}>
        <div className="loader-content">
          <div className="loader-logo">
            <i className="bi bi-wind"></i>
          </div>
          <h2>Loading BreathSafe...</h2>
        </div>
      </div>

      {/* Animated Background */}
      <div className="animated-bg">{shapes}</div>

      {/* Navbar */}
      <nav
        ref={navbarRef}
        style={{
          position: "sticky",
          top: 0,
          width: "100%",
          padding: "12px 24px",
          backdropFilter: "blur(16px)",
          background: themeMode === "dark" ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.95)",
          borderBottom: themeMode === "dark" ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 1000,
          animation: "fadeSlide 0.6s ease",
        }}
      >
        {/* LEFT */}
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              transition: "transform 0.3s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <div
              style={{
                background: "linear-gradient(135deg,#2563eb,#06b6d4)",
                padding: "8px",
                borderRadius: "10px",
                color: "white",
              }}
            >
              <i className="bi bi-wind"></i>
            </div>
            <span
              style={{
                fontSize: "18px",
                fontWeight: "600",
                color: themeMode === "dark" ? "#fff" : "#111",
              }}
            >
              BreathSafe
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                width: "8px",
                height: "8px",
                background: "#22c55e",
                borderRadius: "50%",
                animation: "pulseDot 2s infinite",
              }}
            ></span>
            <span style={{ fontSize: "13px", color: themeMode === "dark" ? "#cbd5e1" : "#555" }}>
              Live
            </span>
          </div>
        </div>

        {/* CENTER */}
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: themeMode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
              padding: "6px 12px",
              borderRadius: "8px",
              minWidth: "250px",
              transition: "all 0.3s ease",
            }}
          >
            <i
              className="bi bi-search"
              style={{
                marginRight: "6px",
                color: themeMode === "dark" ? "#aaa" : "#555",
              }}
            ></i>
            <input
              type="text"
              placeholder="Search city, report..."
              style={{
                border: "none",
                outline: "none",
                background: "transparent",
                width: "100%",
                color: themeMode === "dark" ? "#fff" : "#111",
              }}
              onFocus={(e) => (e.target.parentElement.style.boxShadow = "0 0 0 2px rgba(37,99,235,0.4)")}
              onBlur={(e) => (e.target.parentElement.style.boxShadow = "none")}
            />
          </div>

          <LocationSelector />
        </div>

        {/* RIGHT */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            onClick={() => setUnreadNotifications(0)}
            style={{
              position: "relative",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              fontSize: "18px",
              transition: "transform 0.3s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.15)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <i className="bi bi-bell"></i>
            {unreadNotifications > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-5px",
                  right: "-6px",
                  background: "#ef4444",
                  color: "white",
                  fontSize: "10px",
                  padding: "3px 6px",
                  borderRadius: "50%",
                  animation: "pulseBadge 1.5s infinite",
                }}
              >
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            onClick={toggleTheme}
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              fontSize: "18px",
              transition: "transform 0.4s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "rotate(20deg)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "rotate(0deg)")}
          >
            {themeMode === "dark" ? "🌙" : "☀️"}
          </button>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              padding: "6px 10px",
              borderRadius: "8px",
              transition: "all 0.3s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-3px)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
          >
            <img src="https://i.pravatar.cc/30" alt="User" style={{ borderRadius: "50%" }} />
            <span style={{ fontSize: "14px", color: themeMode === "dark" ? "#fff" : "#111" }}>
              Admin
            </span>
          </div>

          <button
            onClick={() => {
              const cityName = selectedLocation.split(',')[0].trim();
              fetchAirQualityData(cityName);
            }}
            disabled={apiLoading}
            style={{
              border: "none",
              background: "transparent",
              cursor: apiLoading ? "not-allowed" : "pointer",
              fontSize: "18px",
              opacity: apiLoading ? 0.6 : 1,
              animation: apiLoading ? "spin 1s linear infinite" : "spin 6s linear infinite",
              color: themeMode === "dark" ? "#94a3b8" : "#666",
            }}
          >
            <i className="bi bi-arrow-clockwise"></i>
          </button>
        </div>

        <style>
          {`
            @keyframes fadeSlide { from { opacity: 0; transform: translateY(-15px); } to { opacity: 1; transform: translateY(0); } }
            @keyframes pulseDot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.3); opacity: 0.6; } }
            @keyframes pulseBadge { 0% { transform: scale(1); } 50% { transform: scale(1.2); } 100% { transform: scale(1); } }
            @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          `}
        </style>
      </nav>

      {/* Settings Sidebar */}
      <SettingsSidebar />

      {/* Pollutant Modal */}
      <PollutantModal />

      {/* Notification */}
      <Notification />

      {/* Back to Top Button */}
      <BackToTopButton />

      {/* Hero Section */}
      <section className="hero-section" ref={heroRef} id="hero">
        <div className="container">
          <div className="hero-content hero-grid">
            <div className="hero-text-side">
              <h1 className="typing-text">
                {typedText}
                <span className="typing-cursor"></span>
              </h1>
              <p className="lead mb-4">
                Advanced Air Quality Monitoring & Health Risk Assessment
              </p>
              <div className="d-flex gap-3 flex-wrap">
                <button
                  className="btn btn-primary btn-lg rounded-pill px-4"
                  onClick={handleViewDashboard}
                  style={{ cursor: "pointer", transition: "all 0.3s ease", fontWeight: 600 }}
                >
                  <i className="bi bi-play-circle me-2"></i>
                  View Dashboard
                </button>
                <button
                  className="btn btn-outline-primary btn-lg rounded-pill px-4"
                  onClick={handleLearnMore}
                  style={{ cursor: "pointer", transition: "all 0.3s ease", fontWeight: 600 }}
                >
                  <i className="bi bi-info-circle me-2"></i>
                  Learn More
                </button>
              </div>
            </div>

            <div className="hero-video-side">
              <div className="hero-video-wrapper">
                <div className="hero-video" role="region" aria-label="BreathSafe background video">
                  <video autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}>
                    <source src="/ROYALTY_FREE_Factory_Smoke_Stacks_720p.mp4" type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className={`main-container theme-${themeMode}`}>
        <div className="container py-5">
          {/* API Status Indicator */}
          {apiError && (
            <div className="alert alert-danger mb-4">
              <i className="bi bi-exclamation-triangle me-2"></i>
              Error fetching air quality data: {apiError}
            </div>
          )}

          {/* AQI Overview Section */}
          <div className={`content-section section-animate ${visibleSections.has("aqi") ? "visible" : ""}`} ref={aqiRef} id="aqi">
            <div className="aqi-overview">
              <div className="aqi-circular-indicator">
                <div className="aqi-value-large">{animatedValue}</div>
                <div className="aqi-status-badge">
                  <i className={`bi ${aqiStatus.icon} fs-3`}></i>
                  {aqiStatus.status}
                </div>
                <AQIPulseEffect />
              </div>
              <div className="mt-4">
                <h3 style={{ color: aqiStatus.color, marginBottom: "1rem", fontSize: "1.3rem", fontWeight: 700 }}>
                  {selectedLocation}
                </h3>
                <p style={{ color: "#666", marginBottom: "1.5rem", fontSize: "1rem" }}>
                  Current Air Quality Index • Last updated: {lastRefreshTime.toLocaleTimeString()}
                </p>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted" style={{ fontSize: "0.9rem" }}>Good</span>
                  <span className="text-muted" style={{ fontSize: "0.9rem" }}>Moderate</span>
                  <span className="text-muted" style={{ fontSize: "0.9rem" }}>Poor</span>
                  <span className="text-muted" style={{ fontSize: "0.9rem" }}>Severe</span>
                </div>
                <div className="progress mt-2" style={{ height: "10px" }}>
                  <div
                    className="progress-bar"
                    style={{
                      width: "100%",
                      background: "linear-gradient(90deg, #10b981, #f59e0b, #fb923c, #ef4444)",
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Pollutant Cards */}
          <div className={`content-section section-animate ${visibleSections.has("pollutants") ? "visible" : ""}`} ref={pollutantsRef} id="pollutants">
            <h2 className="text-center mb-4">Pollutant Analysis</h2>
            <div className="row g-4">
              {pollutants.map((pollutant, index) => (
                <div className="col-12 col-sm-6 col-md-4 col-lg-2" key={index}>
                  <div
                    className="pollutant-card animate"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <i
                      className={`bi ${pollutant.icon} pollutant-icon`}
                      style={{ color: pollutant.color, "--delay": `${index * 0.2}s`, fontSize: "2rem" }}
                    ></i>
                    <h5>{pollutant.name}</h5>
                    <div className="pollutant-value" style={{ color: pollutant.color }}>
                      {pollutant.value}
                    </div>
                    <div className="pollutant-unit">{pollutant.unit}</div>
                    <span className={`pollutant-status ${pollutant.status}`}>{pollutant.status}</span>
                    <button
                      className="pollutant-details-btn"
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        showPollutantDetails(pollutant);
                      }}
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Metric Cards */}
          <div className={`content-section section-animate ${visibleSections.has("metrics") ? "visible" : ""}`} ref={metricsRef} id="metrics">
            <h2 className="text-center mb-4">Environmental Metrics</h2>
            <div className="row g-4">
              {metrics.map((metric, index) => (
                <div className="col-12 col-sm-6 col-lg-3" key={index}>
                  <div
                    className="metric-card"
                    style={{ "--delay": `${index * 0.5}s`, "--metric-color": metric.color }}
                  >
                    <i className={`bi ${metric.icon} metric-icon`}></i>
                    <h5>{metric.name}</h5>
                    <div className="metric-value">
                      <OdometerNumber value={metric.value.replace(/[^\d]/g, "")} suffix={metric.value.replace(/[\d]/g, "")} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="row g-4">
            {/* AQI Trend Chart */}
            <div className={`section-animate col-lg-7 ${visibleSections.has("chart") ? "visible" : ""}`} ref={chartRef} id="chart">
              <div className="chart-container">
                <h3 className="chart-title">AQI Trend Analysis</h3>
                <div className="time-selector">
                  {["24h", "7d", "30d"].map((range) => (
                    <button
                      key={range}
                      className={`time-btn ${selectedTimeRange === range ? "active" : ""}`}
                      onClick={() => {
                        setSelectedTimeRange(range);
                        showNotification(`Showing ${range} trend data`);
                      }}
                    >
                      {range === "24h" ? "24 Hours" : range === "7d" ? "7 Days" : "30 Days"}
                    </button>
                  ))}
                </div>
                <div style={{ height: "250px", position: "relative" }}>
                  <LineChart data={currentChartData} maxValue={maxValue} />
                  <div className="d-flex justify-content-between mt-3">
                    {currentChartData.map((data, index) => (
                      <small key={index} className="text-muted">{data.time}</small>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Health Risk Indicator */}
            <div className={`section-animate col-lg-5 ${visibleSections.has("risk") ? "visible" : ""}`} ref={riskRef} id="risk">
              <div className="risk-card">
                <h3>Health Risk Assessment</h3>
                <GaugeChart />
                <div className="risk-badge mt-3">
                  <i className={`bi ${healthAdvisory.icon} risk-icon`}></i>
                  {healthAdvisory.level}
                </div>
              </div>
            </div>
          </div>

          {/* Health Advisory */}
          <div className={`content-section section-animate ${visibleSections.has("advisory") ? "visible" : ""}`} ref={advisoryRef} id="advisory">
            <h2 className="text-center mb-4">Health Advisory & Recommendations</h2>
            <div className="row">
              <div className="col-lg-8 mx-auto">
                <div className="alert alert-info mb-4">
                  <i className="bi bi-info-circle me-2"></i>
                  <strong>Current Advisory:</strong> {healthAdvisory.level} • Last updated: {lastRefreshTime.toLocaleString()}
                </div>

                <div className="row">
                  <div className="col-lg-6">
                    <div className="advisory-card animate" style={{ animationDelay: "0.1s" }}>
                      <h4 className="mb-3" style={{ color: healthAdvisory.color }}>
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        Health Tips
                      </h4>
                      {healthAdvisory.tips.map((tip, index) => (
                        <div key={index} className="d-flex align-items-start mb-2">
                          <i className="bi bi-check-circle text-success me-2 mt-1"></i>
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="col-lg-6">
                    <div className="advisory-card animate" style={{ animationDelay: "0.2s" }}>
                      <h4 className="mb-3" style={{ color: healthAdvisory.color }}>
                        <i className="bi bi-lightbulb me-2"></i>
                        Recommendations
                      </h4>
                      {healthAdvisory.recommendations.map((rec, index) => (
                        <div key={index} className="d-flex align-items-start mb-2">
                          <i className="bi bi-arrow-right-short text-primary me-2 mt-1"></i>
                          <span>{rec}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className={`section-animate ${visibleSections.has("footer") ? "visible" : ""}`} ref={footerRef} id="footer">
        <div className="container text-center">
          <h3 className="mb-4">BreathSafe - Academic Project</h3>
          <p className="mb-4">Advanced Air Quality Monitoring System for Environmental Health Research</p>
          <div className="mb-4">
            <i className="bi bi-github footer-icon" style={{ "--delay": "0s" }}></i>
            <i className="bi bi-linkedin footer-icon" style={{ "--delay": "0.2s" }}></i>
            <i className="bi bi-twitter footer-icon" style={{ "--delay": "0.4s" }}></i>
            <i className="bi bi-envelope footer-icon" style={{ "--delay": "0.6s" }}></i>
          </div>
          <p className="mb-0 text-muted">© 2024 BreathSafe - Educational Purpose Only</p>
        </div>
      </footer>
    </>
  );
};

export default BreathSafeDashboard;