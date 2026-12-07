---
id: engineering-warmup-4
title: "Engineering 4: Requests"
courses: [data-analytics, data-science]
topics: [python, data-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: data-engineering
series: engineering-warmups
order: 4
packages: [requests, pandas]
---

### **You will need to download this notebook and work locally if you want to attempt the bonus challenge**

## Make a request from the sunrise API using the base URL here, providing the parameters `lat` (latitude), `lng` (longitude), and `date`. {#t-chq9}

You can google the latitude and longitude of whatever location you want the sunrise and sunset for. **Make sure you provide it in DD format, not DMS** (Works: `57.24` Doesn't work: `52°31′12″N`)

The date should be provided in this format: yyyy-mm-dd

Note: This API does not require an API key.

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
url = 'https://api.sunrise-sunset.org/json?'
# Your code here
```

## Locate the sunset and sunrise times inside the API response JSON {#t-4ez2}

### Hint

`response.json()` will get the dictionary of data out of the API response. You'll then have to use whatever keys or indexes are necessary to access the sunrise and sunset out of the response

### Starter

```python
# Your code here
```

## Create a dictionary called `day_data` with the keys `'sunrise'` and `'sunset'` to store the results from the previous exercise {#t-ua8u}

### Hint

```
day_data = {
  'sunrise': #put sunrise data here
  'sunset': #put sunset data here
}
```

### Starter

```python
# Your code here
```

## Loop through the provided lists of latitudes and longitudes, creating dictionaries like the one from the previous exercise for each location, this time also including the name of the city corresponding with the coordinates. Append each dictionary to a master list called `days_data`. After the loop, turn `days_data` into a pandas data frame. {#t-utzs}

### Hint

```
days_data = []
for city in city_coordinates:
  # make request with coordinates
  # access sunrise and sunset from response
  # organize data into dictionary
  day_data = {
    'city_name': #get city_name from city_coordinates
    'sunrise': #get sunrise from response.json()
    'sunset': #get sunset from response.json()
  }
  # add dictionary to days_data
pd.DataFrame(days_data)
```

### Starter

```python
coordinates = [
    {'city': 'Berlin', 'latitude': 52.5167, 'longitude': 13.3833},
    {'city': 'Munich', 'latitude': 48.1372, 'longitude': 11.5755},
    {'city': 'Hamburg', 'latitude': 53.55, 'longitude':10}
]
# Your code here
```

## Do the same thing as exercise 4 but instead of using the coordinates list provided above, pull the coordinates from your SQL database {#t-fomy .bonus}

(Reminder: you will not be able to do this in Google Colab, you can only access your database when working locally)

### Hint

```
connection_string = _______________________
cities_df = pd.read_sql(______, con=connection_string)

days_data = []

# One trick to looping through a data frame is the method .iterrows()
for i, row in cities_df.iterrows():
  # make request with row['latitude'] and row['longitude']
  # access sunrise and sunset from response
  # organize data into dictionary
  day_data = {
    'city_name': row['city_name']
    'sunrise': #get sunrise from response.json()
    'sunset': #get sunset from response.json()
  }
  # add dictionary to days_data
pd.DataFrame(days_data)

```

### Starter

```python
# Your code here
```
