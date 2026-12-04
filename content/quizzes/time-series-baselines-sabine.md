---
id: time-series-baselines-sabine
title: "Baseline forecasts, stationarity and autocorrelation (Sabine)"
description: "Naive, seasonal naive and drift forecasts, stationary series, the Augmented Dickey-Fuller test, autocorrelation and the ACF plot."
courses: [data-science, data-analytics]
topics: [time-series]
lang: en
set: time-series
order: 1
visibility: hidden
---

## Which best describes the Naive forecasting method? {#q-oa66 .multi}

- [ ] It forecasts future values by taking the average of all past observations.
- [x] It assumes the next value will be the same as the most recent observed value.
- [ ] It adjusts forecasts based on seasonal patterns.
- [x] It is often used as a baseline to compare more complex models.

## When is the seasonal naive method most appropriate? {#q-7mm6 .multi}

- [x] When the data shows repeating patterns at regular intervals.
- [ ] When the time series has no trend or seasonality.
- [ ] When forecasting next period using the last observed value.
- [x] When this year's value tends to be similar to the same season last year.

## Which statements about the drift method are correct? {#q-82ei .multi}

- [x] It assumes the average rate of change will continue into the future.
- [x] It connects the first and last observation and projects forward.
- [ ] It is the same as the Mean method.
- [x] It is useful when there is a steady upward or downward trend.

## Which of the following are characteristics of a stationary time series? {#q-x3v3 .multi}

- [x] The mean stays roughly constant over time.
- [ ] The variance changes dramatically over time.
- [x] There is no persistent trend up or down.
- [ ] The series shows a clear seasonal cycle every year.

## Which statements about the Augmented-Dickey-Fuller (ADF) test are true? {#q-65tq .multi}

- [x] The ADF test checks for the presence of a unit root.
- [ ] The null hypothesis is that the series is stationary.
- [x] A low p-value suggests that the series is likely stationary.
- [x] If the ADF test is not significant, the series is likely non-stationary.

## Which of the following best describes autocorrelation? {#q-rqte .multi}

- [x] It measures how strongly a value in a time series relates to its past values.
- [ ] It shows how similar the series is to an average of other time series.
- [x] High autocorrelation means the series has a kind of “memory”.
- [x] Zero autocorrelation means today’s value is unrelated to previous values.

## What can you learn from an ACF (Autocorrelation Function) plot? {#q-1lrm .multi}

- [ ] Whether the series is correlated with other external variables.
- [x] Whether the series has seasonal patterns (spikes at regular lags).
- [x] Whether the series has short or long memory.
- [x] Whether past values influence future values.
