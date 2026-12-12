# Helping with the Oracle

[Open an issue](https://github.com/PopeKael/The_Oracle_of_Eris/issues) with a way to reproduce the problem, what you expected, what happened, and your browser, operating system and reading mode. A fictional question works nicely. Remove personal details from screenshots and logs. Never publish credentials or private readings.

For a change, keep the patch focused and explain how you checked it. Preserve keyboard controls, the independent draw and the ability to run without an AI service. Discuss significant changes to Eris or the deck first. Include the origin and terms of any proposed third-party assets.

## Checks from the project root

The app uses the Python standard library. Testing the JavaScript also requires a recent Node.js with its built-in test runner. The following checks need no paid services or model downloads.

```sh
python -m unittest discover -s tests -p "test_*.py"
node --test tests/test_chaos_engine.js tests/test_oracle_chamber.js tests/test_personality_eval.js tests/test_soundtrack.js
git diff --check
```

For UI changes, try an offline reading, a follow-up and a fresh draw. Check sound, keyboard access and a narrow screen. Record which checks you ran. Keep any [live model evaluations](docs/ERIS_PERSONALITY_EVALUATION.md) private.
