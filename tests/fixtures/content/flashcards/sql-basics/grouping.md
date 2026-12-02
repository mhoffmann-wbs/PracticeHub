## Which clause filters groups? {#c-hv01}

`HAVING`, after the aggregation.

## {#c-ct01}

What does this count?

```sql
SELECT COUNT(email) FROM users;
```
???
The rows where `email` is not `NULL`.
