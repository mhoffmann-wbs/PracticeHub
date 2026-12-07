---
id: engineering-warmup-5
title: "Engineering 5: Matching keys"
courses: [data-analytics, data-science]
topics: [python, data-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: data-engineering
series: engineering-warmups
order: 5
packages: [requests, pandas]
---

## Loop through the dates in the `dates` list making requests from the sunrise API for Berlin for each date (no need to do anything with the responses yet) {#t-qsfe}

### Hint

Import the requests library and make a request with code like the following:
```
params_dict = {
  'lat': ______,
  'lng': ______,
  'date': ______
}
response = request.get(______, _______)
```

### Starter

```python
# Generating dates list
import datetime as dt
days = [dt.datetime.now() + dt.timedelta(days=n) for n in range(3)] #datetimes for today and next 2 days
dates = [day.strftime('%Y-%m-%d') for day in days] #reformat for API request
dates

# API base URL
url = 'https://api.sunrise-sunset.org/json?'
# Berlin GCS coordinates
lat = 52.5167
lng = 13.3833

# Your code here
```

## Create a list outside the loop called `sunrises` and append the sunrise time for each of the three dates to it. {#t-9b6m}

### Hint

`response.json()` will get the dictionary of data out of the API response. You'll then have to use whatever keys or indexes are necessary to access the sunrise out of the response. Do this inside of the loop and then add just the sunrise to the list.

### Starter

```python
# Your code here
```

## Change the list from being named `sunrises` to being named `data`. Now instead of appending just the sunrise for each day, append a dictionary with the sunrise and sunset for each day. Outside of the loop, convert the `data` list into a pandas data frame {#t-xdwv}

### Hint

```
data = []
for date in dates:
  ... #make request
  day_data = {
    'sunrise': #put sunrise data here
    'sunset': #put sunset data here
  }
  data.append(day_data)

pd.DataFrame(data)
```

### Starter

```python
# Your code here
```

## Loop through this data frame of cities, repeating the same process you did for the previous steps, now for all three cities. You should end with a data frame with 9 rows of sunrises and sunsets. {#t-0tio}

See the hint for a tip on looping through data frames

### Hint

This will require two loops, one looping through cities, and then a nested loop that loops through each day for each city.

The method `df.iterrows()` will make it easier to loop through a data frame. Implementing it looks like this:
```
for i, row in df.iterrows():
  lat = row['latitude']
  ...
```

### Starter

```python
cities_table = pd.DataFrame({'city_id': [1, 2, 3],'city_name': ['Berlin', 'Munich', 'Hamburg'],'latitude': [52.5167, 48.1372, 53.55],'longitude': [13.3833, 11.5755, 10]})
cities_table
```

## Right now we don't know which cities and days these sunrises and sunsets correspond to. Add two new keys to the dictionaries that you are adding to the `data` list, one for the city_id (NOT the city_name) and one for the date. This should add two new columns to the resulting data frame. {#t-g6up}

### Hint

If you used `df.iterrows()` the `row` iterative variable should let you access the proper city_id for each step in the loop.

The code should look something like this:
```
data = []

for i, row in cities_table.iterrows():
  for date in dates:
    ... #make request
    day_data = {
      'city_id': ______,
      'date': ______,
      'sunrise': ______,
      'sunset': ______
    }
    data.append(day_data)

sun_table = pd.DataFrame(data)
```

### Starter

```python
# Your code here
```
