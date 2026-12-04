---
id: time-series-arima-sabine
title: "ARIMA and SARIMA (Sabine)"
description: "The AR, I and MA components of ARIMA, reading an ARIMA(p,d,q) specification, and the seasonal parameters of SARIMA."
courses: [data-science, data-analytics]
topics: [time-series]
lang: en
set: time-series
order: 4
visibility: hidden
---

## What does the "I" component in ARIMA represent? {#q-wc89 .single}

- [ ] Interpolation — filling missing values
- [x] Integration — differencing the series to make it stationary
- [ ] Initialization — starting values for parameters
- [ ] Inversion — converting residuals into forecasts

## Which of the following statements about ARIMA components are true? {#q-ehhn .multi}

- [x] The AR part uses past values of the series as predictors
- [ ] The MA part smooths the series using a simple moving average of past values
- [x] The MA part uses past error terms (residuals) to improve forecasts
- [ ] The I part removes seasonality automatically without differencing

## You are fitting an `ARIMA(2,1,1)` model. Which of the following best describes it? {#q-510u .multi}

- [x] The series is differenced once to remove trend
- [x] It uses the previous 2 values and the previous 1 error term
- [ ] It uses the previous 2 errors and 1 value
- [ ] It assumes no trend or autocorrelation

## What is the main reason for adding the seasonal parameters `(P,D,Q,s)` in a SARIMA model? {#q-vfaz .single}

- [x] To model repeating patterns that occur over fixed intervals
- [ ] To reduce model complexity
- [ ] To capture non-seasonal residual patterns
- [ ] To make the model deterministic rather than stochastic

## In a `SARIMA(1,0,1)(1,1,0)[12]`, what does the `[12]` represent? {#q-p6f6 .single}

- [ ] 12 previous lags are used in the model
- [ ] The series is differenced 12 times
- [x] The seasonal period is 12 (e.g., monthly data with yearly seasonality)
- [ ] The model predicts 12 steps ahead

## In a SARIMA model, what does setting `P=1, D=1, Q=1` typically represent? {#q-4sew .single}

- [ ] The model includes one non-seasonal AR, one MA term, and one first difference
- [ ] The model ignores all seasonal components and uses only the non-seasonal ARIMA structure
- [x] The model includes one seasonal autoregressive term, one seasonal difference, and one seasonal moving average term
- [ ] The model is suitable only for non-seasonal data
