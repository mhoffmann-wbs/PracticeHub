# Test content

A frozen copy of `content/` for the end-to-end tests and some unit tests, so editing the real content (titles, questions, topics) never breaks them. The end-to-end build reads it through `CONTENT_DIR=tests/fixtures/content`. Change it only together with the tests that rely on it.
