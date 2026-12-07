---
id: engineering-warmup-3
title: "Engineering 3: JSONs"
courses: [data-analytics, data-science]
topics: [python, data-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: data-engineering
series: engineering-warmups
order: 3
packages: [pandas]
---

## Access the acceptable opinion from the dictionary and store it in a variable called `acceptable_opinion` {#t-7e6b}

### Hint

You can access a value in a dictionary using the key corresponding to it like so:
```
dictionary = {'key':'value'}

dictionary['key']
```

### Starter

```python
opinions = {'cool':'liking programming',
            'not cool':'not liking programming',
            'acceptable':'thinking programming is cool, but not liking it because its hard'}

# Your code here
```

## Write a for loop that prints each of the opinions in the opinions dictionary {#t-zf15}

### Hint

When using a for loop with a dictionary, the iterative variable stores the keys of the dictionary.

```
dictionary = {'key1':1,
              'key2':2}

for thing in dictionary:
  print(thing)

Output:
key1
key2
```

### Starter

```python
# Your code here
```

## Access the last element in the list of relaxing activities and store it in a variable called `relax` {#t-tpni}

### Hint

You can get the last element in a list by indexing with -1

```
list_of_things = ['thing', 'another thing', 'the last thing']

print(list_of_things[-1])

Output:
the last thing
```

With nested collections, you can chain indexes and keys together
```
nested_collection = {'collection1':['collection1_item1', collection1_item2'],
                     'collection2':['more stuff', 'in this', 'other collection']
                     }

print(nested_collection['collection1'][0])

Output:
collection1_item1
```

### Starter

```python
activities = {'Fulfilling':['work on projects', 'read', 'spend time with loved ones'],
              'Healthy':['exercise', 'cook healthy meals', 'meditate'],
              'Relaxing':['watch something', 'play a game', 'go on a walk']}

# Your code here
```

## Choose a movie or show from the Netflix part of the `json` dictionary and access it with keys and indices. Do the same with a movie or show from Disney+. {#t-ig1e}

### Hint

With nested collections, you can chain indices and keys together
```
nested_collection = {'collection1':['collection1_item1', collection1_item2'],
                     'collection2':['more stuff', 'in this', 'other collection']
                     }

print(nested_collection['collection1'][0])

Output:
collection1_item1
```

### Starter

```python
json = {'Netflix':{'movies':['Meet the Parents', 'A Beautiful Mind', 'Palm Springs'],
                   'shows':['Breaking Bad', 'Avatar the Last Airbender', 'The Office']},
        'Disney+':{'movies':['Inside Out', 'The Incredibles', 'Star Wars: A New Hope'],
                   'shows':['New Girl', 'Futurama', 'Always Sunny in Philadelphia']},
        'YouTube':{'videos':[{'title':'This Video Has 72,500,897 Views',
                              'link':'https://www.youtube.com/watch?v=BxV14h0kFs0',
                              'views':72500887},
                             {'title':'But what is a GPT? Visual intro to transformers | Chapter 5, Deep Learning',
                              'link':'https://www.youtube.com/watch?v=wjZofJX0v4M',
                              'views':2995585}
                            ],
                   'channels':['Tom Scott', '3Blue1Brown']
                   }
}

 # Your code here
```

## Choose a youtube video in the `json` dictionary and access its title {#t-9585}

### Hint

With nested collections, you can chain indices and keys together
```
nested_collection = {'collection1':['collection1_item1', collection1_item2'],
                     'collection2':['more stuff', 'in this', 'other collection']
                     }

print(nested_collection['collection1'][0])

Output:
collection1_item1
```

### Starter

```python
# Your code here
```

## Create a new dictionary with three key value pairs. The keys should be `'Netflix'`, `'Disney+'` and `'YouTube'` and the values should be the titles you accessed in the previous two exercises.  Then convert that dictionary into a pandas data frame. {#t-eyge}

### Hint

Create a dictionary the same way demonstrated above:
```
dictionary = {'key1':'value1',
              'key2':'value2',
              'key3':'value3'
              }
```
You can use `pd.DataFrame(dictionary)` to convert a dictionary into a data frame

### Starter

```python
# Your code here
```

## Loop through the `json` dictionary, trying to access the values associated with the key `'shows'` for Netflix, Disney+, and YouTube without getting an error (despite the fact that YouTube has no `'shows'` key). Print the list of shows for each platform. {#t-yexh .bonus}

(Check the hint for a dictionary method that helps with this.)

### Hint

Using `dictionary.get(key)` will attempt to access the value paired with this key in the dictionary, but if the key doesn't exist, rather than resulting in an error, the code will return `None`.

### Starter

```python
# Your code here
```

## Run the cell below without looking at the code. Then use Python to explore the inside of the `json2` dictionary (created in the hidden code cell) and try to access the link to the "Who cares about topology" video by 3Blue1Brown. {#t-2vr5 .bonus}

### Hint

Proceed further into the tree one branch at a time, incrementally adding new keys or indices and running the code again each time.

The very first symbol in the output, either `{` or `[`, tells you whether you'll need to use a key or an index next.

You can use `dictionary.keys()` to get a list of keys for a dictionary. This can help you get a sense of your options for the next step.

### Starter

```python
#@title Run this cell by hovering over it and clicking the play button that pops up on the left
json2 = {'YouTube':{'channels':[{'name':'3Blue1Brown','playlists':[{'title':'Physics','videos':[{'title':'Polarized light in the sugar water | Optics puzzels 1','link':'https://www.youtube.com/watch?v=QCX62YJCmGk&list=PLZHQObOWTQDPHLHBuY0nPbAQ_WGEjtzLW&index=1','views':1032955},{'title':'Explaining the barber pole effect from the origins of light | Optics puzzles 2','link':'https://www.youtube.com/watch?v=aXRTczANuIs&list=PLZHQObOWTQDPHLHBuY0nPbAQ_WGEjtzLW&index=2','views':736053},{'title':'But why would light "slow down"? Optics puzzles 3','link':'https://www.youtube.com/watch?v=KTzGBJPuJwM&list=PLZHQObOWTQDPHLHBuY0nPbAQ_WGEjtzLW&index=3','views':1356162}]},{'title':'Neat proofs/perspectives','videos':[{'title':'The hardest problem on the hardest test','link':'https://www.youtube.com/watch?v=OkmNXy7er84&list=PLZHQObOWTQDPSKntUcMArGheySM4gL7wS&index=1','views':15684772},{'title':'Why is pi here? And why is it squared? A geometric answer to the Basel problem','link':'https://www.youtube.com/watch?v=d-o3eB9sfls&list=PLZHQObOWTQDPSKntUcMArGheySM4gL7wS&index=2','views':6205748},{'title':'Who cares about topology (Inscribed rectangle problem)','link':'https://www.youtube.com/watch?v=AmgkSdhK4K8&list=PLZHQObOWTQDPSKntUcMArGheySM4gL7wS&index=3','views':3205681}]}]},{'name':'Tom Scott','videos':[{'title':'This Video Has 72,500,897 Views','link':'https://www.youtube.com/watch?v=BxV14h0kFs0','views':72500887},{'title':'I tried using AI. It scared me.','link':'https://www.youtube.com/watch?v=jPhJbKBuNnA','views':7439923}]}],'users':['Alex, Anindita', 'Anca', 'Choncha', 'Dana', 'Eddy', 'Julia', 'Reyhaneh', 'Sushma', 'Sainath', 'Williams']},'Netflix':{'movies':['Meet the Parents', 'A Beautiful Mind', 'Palm Springs'],'shows':['Breaking Bad', 'Avatar the Last Airbender', 'The Office']},'Disney+':{'movies':['Inside Out', 'The Incredibles', 'Star Wars: A New Hope'],'shows':['New Girl', 'Futurama', 'Always Sunny in Philadelphia']}}
```
