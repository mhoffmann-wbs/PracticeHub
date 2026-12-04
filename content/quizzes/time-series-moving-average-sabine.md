---
id: time-series-moving-average-sabine
title: "Moving average models (Sabine)"
description: "Why moving averages are used, the effect of small and large window sizes, how the window slides and why the forecast lags behind sudden shifts."
courses: [data-science, data-analytics]
topics: [time-series]
lang: en
set: time-series
order: 3
visibility: hidden
---

## What is the main purpose of using moving average in time series forecasting? {#q-6hwn .multi}

- [x] To smooth out short-term noise
- [x] To highlight longer-term trends
- [ ] To identify seasonality patterns directly
- [ ] To remove all variation from the data

## What happens when you choose a very small window size for a moving average (e.g. `window = 2`)? {#q-qwh8 .multi}

- [ ] The forecast will ignore recent data
- [ ] The forecast changes slowly over time
- [x] The forecast reacts quickly to recent changes
- [x] The forecast becomes more noisy and less smooth

## If you choose a very large window size (e.g. 12 months instead of 3), what is the typical effect? {#q-gmlg .multi}

- [x] The forecast becomes smoother
- [ ] The forecast becomes more sensitive to recent spikes
- [x] The forecast lags behind turning points
- [ ] The forecast reacts very quickly to new trends

## Which statement best describes how a window slides in a simple moving average model? {#q-sd94 .single}

- [ ] The window grows continuously and never removes past data
- [x] Each time a new actual data point arrives, the oldest point in the window is removed
- [ ] The window jumps randomly across the dataset
- [ ] The forecast uses only the first value in the series to update the average

## Why does a moving average forecast often ‘lag behind’ a sudden upward or downward shift in the data? {#q-gmn0 .single}

- [ ] Because it does not use historical data at all
- [ ] Because it predicts based purely on seasonality
- [ ] Because the window automatically adjusts to future values
- [x] Because it averages older values along with recent ones
