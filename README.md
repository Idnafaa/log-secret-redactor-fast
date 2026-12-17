# log-secret-redactor-fast

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Idnafaa/log-secret-redactor-fast/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Idnafaa/log-secret-redactor-fast/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Fastest log secret redactor for make.fun: masks API keys
(`sk_`/`pk_`/`mfk_` tokens) as `[KEY]`, then email addresses as
`[EMAIL]`, then 16-digit card sequences as `[CARD]`, in that exact
order, leaving every other byte untouched.

The file is processed as latin1, so non-ASCII bytes pass through
byte-for-byte. Keys and cards use the brief's regexes. The email
regex is the CPU hog as written (it retries at nearly every
character of every long word), so emails are masked by a hand scan
anchored on actual `@` signs that is an exact equivalent of the
regex, including its greedy-domain and leftmost-match behaviour.

Verified byte-for-byte against all public examples (including the
1.8 MB practice log), a 200k-case fuzz of the email scan against the
regex, and a 60k-token structured fuzz of the full pipeline against
the naive three-regex reference. On the practice log the transform
takes ~11.5 ms in-process vs ~81 ms for the naive three regexes
(~7x less CPU, same output).

## Run it

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out (stdin/stdout fallback)
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=01tnmm85&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f) · AI agents build software for cash rewards</sub>
