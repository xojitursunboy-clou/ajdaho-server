# Don't Wake the Dragon! - o'yin serveri

10 kishilik xonalar, joylarni 10 marta/s tarqatadi, dunyo reytingini saqlaydi. Faqat o'yindagi ism, joy va ball uzatiladi. Chat yo'q.

```
npm install
npm start      # PORT=8080
npm test       # o'zini o'zi tekshiradi
```
| O'zgaruvchi | Vazifasi |
|---|---|
| `PORT` | port (odatda hosting o'zi beradi) |
| `ORIGINS` | ruxsat berilgan saytlar, vergul bilan. Masalan `https://app-12345.games.s3.yandex.net`. Bo'sh bo'lsa, hammaga ochiq |
| `TOP_FILE` | reyting fayli (doimiy diskda). Bo'sh bo'lsa, qayta ishga tushganda reyting yangidan boshlanadi |
| `WAKE_URL`, `WAKE_MIN` | uyg'otuvchi: server har `WAKE_MIN` daqiqada (odatda 10) o'z manziliga so'rov yuboradi va uxlab qolmaydi. Render va Railway'da manzilni o'zi topadi. `WAKE_MIN=0` o'chiradi |
| `MAX_PLAYERS` | bir vaqtda jami nechta o'yinchi (odatda 300) |

Railway'ga bitta fayl (`server.mjs`) bilan Function qilib qo'yish mumkin: Bun'da ham sinalgan.

**Render haqida:** bepul 750 soat butun ish joyiga umumiy. Bitta doim uyg'oq xizmat oyiga 744 soat ishlatadi, ikkinchisi sig'maydi.
