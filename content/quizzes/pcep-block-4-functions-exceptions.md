---
id: pcep-block-4-functions-exceptions
title: "PCEP block 4: Functions and exceptions"
description: Return values, parameters and arguments, keyword arguments, default values, recursion, the global keyword, and the built-in exception hierarchy.
courses: [data-science, data-analytics]
topics: [python, certification]
lang: en
set: pcep
order: 4
visibility: hidden
---

## What does a Python function return by default? {#q-874e .single}

- [ ] `False`
- [ ] An empty string
- [x] `None`
- [ ] `0`

## Which call uses keyword arguments? {#q-4u43 .single}

- [ ] `func(3, 4)`
- [ ] `func(*3, **4)`
- [x] `func(a=3, b=4)`
- [ ] `func(3, b=4)`

## Which exception is most specific for an invalid list index? {#q-w99g .single}

- [x] `IndexError`
- [ ] `ValueError`
- [ ] `TypeError`
- [ ] `LookupError`

## What happens if an exception is not handled in a function? {#q-l9e0 .single}

- [ ] It is ignored
- [x] It propagates to the caller
- [ ] It is converted to `None`
- [ ] The function restarts automatically

## What does the `return` keyword do in a function? {#q-o1qr .single}

- [x] Ends the function and sends a value back
- [ ] Starts recursion
- [ ] Imports a module
- [ ] Creates a local variable

## What does recursion mean? {#q-dj4s .single}

- [ ] A function that returns `None`
- [x] A function calling itself
- [ ] A function with no parameters
- [ ] A function using global variables

## Parameters are defined in a function. What are arguments? {#q-ch04 .single}

- [ ] Return values
- [ ] Variables inside the function
- [ ] Imported names
- [x] Values passed to the function call

## Which call uses mixed argument passing without error? {#q-ziko .single}

- [ ] `func(*1, **2)`
- [x] `func(1, b=2)`
- [ ] `func(1=a, 2=b)`
- [ ] `func(a=1, 2)`

## Which of the following function definitions will cause a `SyntaxError` in Python? {#q-4utt .single}

- [ ] `def func(b=1, a=2):`
- [ ] `def func(a, b=2):`
- [x] `def func(a=1, b):`
- [ ] `def func(a, b):`

## What data type is returned by a function that explicitly returns multiple values separated by commas, such as `return 1, 2, 3`? {#q-fcp5 .single}

- [ ] `list`
- [x] `tuple`
- [ ] `dict`
- [ ] `set`

## What is a default parameter value used for? {#q-vuxq .single}

- [ ] It raises an exception
- [ ] It hides a global variable
- [ ] It creates recursion
- [x] It makes an argument optional

## What does the `global` keyword do? {#q-i3r3 .single}

- [ ] It imports names from another file
- [ ] It creates a new local variable
- [x] It lets a function use a global variable and modify it permanently
- [ ] It stops exception propagation

## Which class is the base of most built-in exceptions? {#q-piy7 .single}

- [ ] `LookupError`
- [x] `Exception`
- [ ] `ArithmeticError`
- [ ] `BaseException`

## What is the direct parent class of the `Exception` class in Python's built-in exception hierarchy? {#q-hsmd .single}

- [ ] `LookupError`
- [x] `BaseException`
- [ ] `StandardError`
- [ ] `RuntimeError`

## Which exception is a direct subclass of `ArithmeticError` in Python? {#q-qiar .single}

- [ ] `TypeError`
- [x] `ZeroDivisionError`
- [ ] `ValueError`
- [ ] `KeyError`

## Which exception is an abstract base exception class grouping errors like `KeyError` and `IndexError` together? {#q-p4fg .single}

- [ ] `TypeError`
- [x] `LookupError`
- [ ] `ValueError`
- [ ] `ArithmeticError`

## Which two exceptions inherit directly from `BaseException`? {#q-1jx0 .multi}

- [x] `KeyboardInterrupt`
- [ ] `TypeError`
- [ ] `ValueError`
- [x] `SystemExit`

## What runtime exception is raised by Python when executing the following operation: `int("12.34")`? {#q-vc7s .single}

- [x] `ValueError`
- [ ] `AttributeError`
- [ ] `TypeError`
- [ ] `SyntaxError`

## Which exception is an abstract base for mathematical errors? {#q-r6z1 .single}

- [ ] `TypeError`
- [x] `ArithmeticError`
- [ ] `LookupError`
- [ ] `IndexError`

## What exception will Python raise when executing the statement `int("python")`? {#q-6kbo .single}

- [x] `ValueError`
- [ ] `NameError`
- [ ] `AttributeError`
- [ ] `TypeError`

## Which exception is most likely for a missing dictionary key? {#q-c87x .single}

- [ ] `TypeError`
- [x] `KeyError`
- [ ] `IndexError`
- [ ] `ValueError`

## What does `Exception` usually catch? {#q-84z2 .single}

- [ ] `SystemExit` and `KeyboardInterrupt`
- [ ] Only syntax errors
- [x] Most normal errors
- [ ] Only recursion errors
