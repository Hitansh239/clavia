/* ==================================================================
   Obligations (26 Nov 2026)
   For the General Counsel: everything our signed contracts commit us,
   and the other side, to do. A table first, like Intake; a row opens
   the obligation with its contract beside it, at the clause it was read
   from. V2 adds the resolve flow: the next step, prepared, on each one.
   Data: obligations-data.js. Routes: #obligations, #obligations/OB-2101,
   #obligations/v1 and #obligations/v2 (the version), #obligations/empty.
================================================================== */

const OB_NAME = 'Obligations';
/* the next-step card on the Overview ("Ready for you · Review & Send"): removed 1 Dec at Rohan's word; true brings it back */
const OB_FX_NEXT = false;
/* Link Contract on the Contract heading: off for now (1 Dec); true brings it back */
const OB_FX_LINK = false;
/* literal paths so the build can inline them (2 Dec: a template path broke on the deployed site) */
const OB_BRAND = { outlook: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2ZXJzaW9uPSIxLjEiIHZpZXdCb3g9IjYwIDkwLjQgNTcwLjAyIDUzOS42NyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhcjAiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iOS45ODkwOCIgeTE9IjIyLjM2NDkwMSIgeDI9IjMwLjkzMjE5OSIgeTI9IjkuMzc0OTUiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMTUsMCwwLDE1LDAsMCkiPgo8c3RvcCBvZmZzZXQ9IjAiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigxMi41NDkwMiUsNjUuNDkwMTk2JSw5OC4wMzkyMTYlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPHN0b3Agb2Zmc2V0PSIwLjQiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigyMy4xMzcyNTUlLDgzLjUyOTQxMiUsMTAwJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDc2Ljg2Mjc0NSUsNjkuMDE5NjA4JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXIxIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjE3LjE5NzIwMSIgeTE9IjI2Ljc5NDUiIHgyPSIyOC44NTYxOTkiIHkyPSI4LjEyNTc1IiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwIiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoOC42Mjc0NTElLDM1LjI5NDExOCUsODUuMDk4MDM5JSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMC41MDA4IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoOS40MTE3NjUlLDUwLjE5NjA3OCUsODkuODAzOTIyJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDUyLjE1Njg2MyUsNTIuOTQxMTc2JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXIyIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjI1LjcwMDUiIHkxPSIyNy4wNDg0MDEiIHgyPSIxMi43NTYzIiB5Mj0iMTYuNTAxMzAxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwLjIzNjk0NiIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDI2LjY2NjY2NyUsNTQuMTE3NjQ3JSwxMDAlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPHN0b3Agb2Zmc2V0PSIwLjc5MjExMyIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDAlLDE5LjYwNzg0MyUsNjkuNDExNzY1JSk7c3RvcC1vcGFjaXR5OjAuMjsiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXIzIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjI0LjA1MzQiIHkxPSIzMS4xMDk5IiB4Mj0iNDQuNTA5OTk4IiB5Mj0iMTguMDE3NyIgZ3JhZGllbnRUcmFuc2Zvcm09Im1hdHJpeCgxNSwwLDAsMTUsMCwwKSI+CjxzdG9wIG9mZnNldD0iMCIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDEwLjE5NjA3OCUsMjYuMjc0NTElLDY1LjA5ODAzOSUpO3N0b3Atb3BhY2l0eToxOyIvPgo8c3RvcCBvZmZzZXQ9IjAuNDkyMjY3IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoMTIuNTQ5MDIlLDMyLjE1Njg2MyUsNzkuNjA3ODQzJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDM3LjI1NDkwMiUsMTIuNTQ5MDIlLDc5LjYwNzg0MyUpO3N0b3Atb3BhY2l0eToxOyIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhcjQiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iMjkuODI4MSIgeTE9IjMwLjMyNzI5OSIgeDI9IjE3LjM5NzQ5OSIgeTI9IjE5LjU3MDgwMSIgZ3JhZGllbnRUcmFuc2Zvcm09Im1hdHJpeCgxNSwwLDAsMTUsMCwwKSI+CjxzdG9wIG9mZnNldD0iMCIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDAlLDI3LjA1ODgyNCUsNzIuNTQ5MDIlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPHN0b3Agb2Zmc2V0PSIwLjY2OTg1OSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDUuMDk4MDM5JSwxMi4xNTY4NjMlLDQxLjE3NjQ3MSUpO3N0b3Atb3BhY2l0eTowLjI7Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsMCIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDAuMDAwMDAwMDAwMDAwMDI0ODAyLC00MDUuMDQwNTEyLDQzOC4zOTMwMDIsMC4wMDAwMDAwMDAwMDAwMjY4NDQsMzYwLjAyNzAwOCwxMDIuMjY4MjAyKSI+CjxzdG9wIG9mZnNldD0iMC41NjgxODIiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigxNS4yOTQxMTglLDM3LjI1NDkwMiUsOTQuMTE3NjQ3JSk7c3RvcC1vcGFjaXR5OjA7Ii8+CjxzdG9wIG9mZnNldD0iMC45OTI0MjQiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigwJSwxMi45NDExNzYlLDQ2LjY2NjY2NyUpO3N0b3Atb3BhY2l0eToxOyIvPgo8L3JhZGlhbEdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhcjUiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iNDEuOTk4MDAxIiB5MT0iMjkuOTQzMSIgeDI9IjIzLjg1MTciIHkyPSIyOS45NDMxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwIiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoMzAuMTk2MDc4JSw3Ni44NjI3NDUlLDEwMCUpO3N0b3Atb3BhY2l0eToxOyIvPgo8c3RvcCBvZmZzZXQ9IjAuMTk2MTQ1IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoNS44ODIzNTMlLDY4LjYyNzQ1MSUsMTAwJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsMSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDEyMi43Mzk1OSwtMTIyLjczOTU5LDEyMi43Mzk1OSwxMjIuNzM5NTksNDIxLjM5MjAwMiw1NjguNjc1NTE4KSI+CjxzdG9wIG9mZnNldD0iMC4yNTk0NzciIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigwJSwzNy42NDcwNTklLDgxLjk2MDc4NCUpO3N0b3Atb3BhY2l0eTowLjQ7Ii8+CjxzdG9wIG9mZnNldD0iMC45MDgxNjYiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigxLjE3NjQ3MSUsNTEuMzcyNTQ5JSw5NC41MDk4MDQlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPC9yYWRpYWxHcmFkaWVudD4KPHJhZGlhbEdyYWRpZW50IGlkPSJyYWRpYWwyIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgY3g9IjAiIGN5PSIwIiBmeD0iMCIgZnk9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMzU3LjQwNzAyMiwtNDY4LjQ0NTkyNiw0MjMuNTk0NTY4LDMyMy4xODcwODUsMTU5LjQ3MTAwMiw2OTcuMDgwMDAyKSI+CjxzdG9wIG9mZnNldD0iMC43MzIzMTciIHN0eWxlPSJzdG9wLWNvbG9yOnJnYig5NS42ODYyNzUlLDY1LjQ5MDE5NiUsOTYuODYyNzQ1JSk7c3RvcC1vcGFjaXR5OjA7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDk1LjY4NjI3NSUsNjUuNDkwMTk2JSw5Ni44NjI3NDUlKTtzdG9wLW9wYWNpdHk6MC41MDE5NjE7Ii8+CjwvcmFkaWFsR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsMyIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KC0xNzAuODYwODY4LDI1OS43MjU0MDYsLTY3NC4wMTgxMzMsLTQ0My40MDQxNTIsMjc4LjU2MjAxMiw0MTIuOTc4NTA2KSI+CjxzdG9wIG9mZnNldD0iMCIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDI4LjYyNzQ1MSUsODcuMDU4ODI0JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPHN0b3Agb2Zmc2V0PSIwLjcyNDM0OSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDE2LjA3ODQzMSUsNzYuNDcwNTg4JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPC9yYWRpYWxHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXI2IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjMuNDU3NTYiIHkxPSIzNy44NzIyOTkiIHgyPSIyMC45MjkxIiB5Mj0iMzcuODU5Njk5IiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwLjIwNTg4MiIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDQyLjM1Mjk0MSUsODcuODQzMTM3JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPHN0b3Agb2Zmc2V0PSIwLjUzNSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDMxLjM3MjU0OSUsODMuNTI5NDEyJSwxMDAlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPC9saW5lYXJHcmFkaWVudD4KPHJhZGlhbEdyYWRpZW50IGlkPSJyYWRpYWw0IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgY3g9IjAiIGN5PSIwIiBmeD0iMCIgZnk9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMjE1Ljc2NzE5LDIzMC43NjkxMjUsLTIzMC43NjkxMjUsMjE1Ljc2NzE5LDU5LjE0MzY0OSwzNTQuMjMxMDA1KSI+CjxzdG9wIG9mZnNldD0iMC4wMzg4NzciIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigwJSw1Ni44NjI3NDUlLDEwMCUpO3N0b3Atb3BhY2l0eToxOyIvPgo8c3RvcCBvZmZzZXQ9IjAuOTE5MTE5IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoOS40MTE3NjUlLDIzLjkyMTU2OSUsNjcuODQzMTM3JSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjwvcmFkaWFsR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsNSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDAuMDAwMDAwMDAwMDAwMDEwMjg3LDE2Ny45OTk5OTcsLTE5My43ODIwMDUsMC4wMDAwMDAwMDAwMDAwMTE4NjYsMTgwLDQ5MS4xNTg1MDQpIj4KPHN0b3Agb2Zmc2V0PSIwLjU1Nzc5NiIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDUuODgyMzUzJSw2NC43MDU4ODIlLDk2Ljg2Mjc0NSUpO3N0b3Atb3BhY2l0eTowOyIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYig0NS40OTAxOTYlLDc3LjY0NzA1OSUsMTAwJSk7c3RvcC1vcGFjaXR5OjAuNTAxOTYxOyIvPgo8L3JhZGlhbEdyYWRpZW50Pgo8L2RlZnM+CjxnIGlkPSJzdXJmYWNlMSI+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjApOyIgZD0iTSA0NjMuOTg0Mzc1IDE0MC4xNDQ1MzEgTCAxMTkuNjM2NzE5IDM1OC40MTQwNjIgTCA5MC4wMjM0MzggMzExLjY5NTMxMiBMIDkwLjAyMzQzOCAyNzEuNDM3NSBDIDkwLjAyMzQzOCAyNTYuNzgxMjUgOTcuNDQ1MzEyIDI0My4xMjEwOTQgMTA5Ljc0MjE4OCAyMzUuMTQ0NTMxIEwgMzA5LjkxMDE1NiAxMDUuMjU3ODEyIEMgMzQwLjQwNjI1IDg1LjQ2ODc1IDM3OS42ODc1IDg1LjQ2NDg0NCA0MTAuMTg3NSAxMDUuMjUgWiBNIDQ2My45ODQzNzUgMTQwLjE0NDUzMSAiLz4KPHBhdGggc3R5bGU9IiBzdHJva2U6bm9uZTtmaWxsLXJ1bGU6bm9uemVybztmaWxsOnVybCgjbGluZWFyMSk7IiBkPSJNIDQwNy4xMDE1NjIgMTAzLjMzOTg0NCBDIDQwOC4xMzY3MTkgMTAzLjk1MzEyNSA0MDkuMTY0MDYyIDEwNC41OTM3NSA0MTAuMTgzNTk0IDEwNS4yNTM5MDYgTCA1NjYuMzk4NDM4IDIwNi41ODU5MzggTCAxNzkuMDYyNSA0NTIuMTA1NDY5IEwgMTE5LjYyNSAzNTguMzM1OTM4IEwgNDAzLjg5NDUzMSAxNzcuODAwNzgxIEMgNDMwLjgyMDMxMiAxNjAuNjk5MjE5IDQzMiAxMjIuMjMwNDY5IDQwNy4xMDE1NjIgMTAzLjMzOTg0NCBaIE0gNDA3LjEwMTU2MiAxMDMuMzM5ODQ0ICIvPgo8cGF0aCBzdHlsZT0iIHN0cm9rZTpub25lO2ZpbGwtcnVsZTpub256ZXJvO2ZpbGw6dXJsKCNsaW5lYXIyKTsiIGQ9Ik0gNDA3LjEwMTU2MiAxMDMuMzM5ODQ0IEMgNDA4LjEzNjcxOSAxMDMuOTUzMTI1IDQwOS4xNjQwNjIgMTA0LjU5Mzc1IDQxMC4xODM1OTQgMTA1LjI1MzkwNiBMIDU2Ni4zOTg0MzggMjA2LjU4NTkzOCBMIDE3OS4wNjI1IDQ1Mi4xMDU0NjkgTCAxMTkuNjI1IDM1OC4zMzU5MzggTCA0MDMuODk0NTMxIDE3Ny44MDA3ODEgQyA0MzAuODIwMzEyIDE2MC42OTkyMTkgNDMyIDEyMi4yMzA0NjkgNDA3LjEwMTU2MiAxMDMuMzM5ODQ0IFogTSA0MDcuMTAxNTYyIDEwMy4zMzk4NDQgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjMpOyIgZD0iTSAzMzMuNjAxNTYyIDQ5OC45ODgyODEgTCAxNzkuMDY2NDA2IDQ1Mi4xMDkzNzUgTCA1MDcuNjI4OTA2IDI0My44MzU5MzggQyA1MzUuMzAwNzgxIDIyNi4yOTY4NzUgNTM1LjIzMDQ2OSAxODUuODk4NDM4IDUwNy40OTYwOTQgMTY4LjQ1NzAzMSBMIDUwNi4wMTU2MjUgMTY3LjUyNzM0NCBMIDUxMC4yNzczNDQgMTcwLjE3NTc4MSBMIDYxMC4yNzM0MzggMjM1LjA0Mjk2OSBDIDYyMi41NzQyMTkgMjQzLjAxOTUzMSA2MjkuOTk2MDk0IDI1Ni42ODM1OTQgNjI5Ljk5NjA5NCAyNzEuMzQzNzUgTCA2MjkuOTk2MDk0IDMxMC4zMDQ2ODggWiBNIDMzMy42MDE1NjIgNDk4Ljk4ODI4MSAiLz4KPHBhdGggc3R5bGU9IiBzdHJva2U6bm9uZTtmaWxsLXJ1bGU6bm9uemVybztmaWxsOnVybCgjbGluZWFyNCk7IiBkPSJNIDMzMy42MDE1NjIgNDk4Ljk4ODI4MSBMIDE3OS4wNjY0MDYgNDUyLjEwOTM3NSBMIDUwNy42Mjg5MDYgMjQzLjgzNTkzOCBDIDUzNS4zMDA3ODEgMjI2LjI5Njg3NSA1MzUuMjMwNDY5IDE4NS44OTg0MzggNTA3LjQ5NjA5NCAxNjguNDU3MDMxIEwgNTA2LjAxNTYyNSAxNjcuNTI3MzQ0IEwgNTEwLjI3NzM0NCAxNzAuMTc1NzgxIEwgNjEwLjI3MzQzOCAyMzUuMDQyOTY5IEMgNjIyLjU3NDIxOSAyNDMuMDE5NTMxIDYyOS45OTYwOTQgMjU2LjY4MzU5NCA2MjkuOTk2MDk0IDI3MS4zNDM3NSBMIDYyOS45OTYwOTQgMzEwLjMwNDY4OCBaIE0gMzMzLjYwMTU2MiA0OTguOTg4MjgxICIvPgo8cGF0aCBzdHlsZT0iIHN0cm9rZTpub25lO2ZpbGwtcnVsZTpub256ZXJvO2ZpbGw6dXJsKCNyYWRpYWwwKTsiIGQ9Ik0gNDEwLjE4NzUgMTA1LjI1IEMgMzc5LjY4NzUgODUuNDY0ODQ0IDM0MC40MDYyNSA4NS40Njg3NSAzMDkuOTA2MjUgMTA1LjI1NzgxMiBMIDEwOS43NDIxODggMjM1LjE0NDUzMSBDIDk3LjQ0NTMxMiAyNDMuMTIxMDk0IDkwLjAyMzQzOCAyNTYuNzgxMjUgOTAuMDIzNDM4IDI3MS40Mzc1IEwgOTAuMDIzNDM4IDI3My40MDYyNSBDIDkwLjUwNzgxMiAyODguMTIxMDk0IDk4LjI1IDMwMS42Nzk2ODggMTEwLjc1NzgxMiAzMDkuNTY2NDA2IEwgMzU5LjY0NDUzMSA0NjYuNDc2NTYyIEwgNjA5LjE2MDE1NiAzMDkuODA0Njg4IEMgNjIyLjEyMTA5NCAzMDEuNjY3OTY5IDYyOS45ODQzNzUgMjg3LjQ0MTQwNiA2MjkuOTg0Mzc1IDI3Mi4xNDA2MjUgTCA2MjkuOTg0Mzc1IDMxMC4zMDg1OTQgTCA2MjkuOTkyMTg4IDI3MS4zNDM3NSBDIDYyOS45OTIxODggMjU2LjY4MzU5NCA2MjIuNTY2NDA2IDI0My4wMjM0MzggNjEwLjI2OTUzMSAyMzUuMDQyOTY5IFogTSA0MTAuMTg3NSAxMDUuMjUgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjUpOyIgZD0iTSAzMTUuNzY5NTMxIDYzMC4wNTA3ODEgTCA1MzYuMjE4NzUgNjMwLjA1MDc4MSBDIDU4Ny45OTYwOTQgNjMwLjA1MDc4MSA2MjkuOTY4NzUgNTg4LjA3ODEyNSA2MjkuOTY4NzUgNTM2LjMwMDc4MSBMIDYyOS45Njg3NSAyNzIuMTQwNjI1IEMgNjI5Ljk2ODc1IDI4Ny40NDE0MDYgNjIyLjEwNTQ2OSAzMDEuNjY3OTY5IDYwOS4xNDg0MzggMzA5LjgwNDY4OCBMIDI4MS4yNDIxODggNTE1LjY5NTMxMiBDIDI2My41NTQ2ODggNTI2LjgwNDY4OCAyNTIuODIwMzEyIDU0Ni4yMjI2NTYgMjUyLjgyMDMxMiA1NjcuMTA5Mzc1IEMgMjUyLjgyNDIxOSA2MDEuODcxMDk0IDI4MS4wMDM5MDYgNjMwLjA1MDc4MSAzMTUuNzY5NTMxIDYzMC4wNTA3ODEgWiBNIDMxNS43Njk1MzEgNjMwLjA1MDc4MSAiLz4KPHBhdGggc3R5bGU9IiBzdHJva2U6bm9uZTtmaWxsLXJ1bGU6bm9uemVybztmaWxsOnVybCgjcmFkaWFsMSk7IiBkPSJNIDMxNS43Njk1MzEgNjMwLjA1MDc4MSBMIDUzNi4yMTg3NSA2MzAuMDUwNzgxIEMgNTg3Ljk5NjA5NCA2MzAuMDUwNzgxIDYyOS45Njg3NSA1ODguMDc4MTI1IDYyOS45Njg3NSA1MzYuMzAwNzgxIEwgNjI5Ljk2ODc1IDI3Mi4xNDA2MjUgQyA2MjkuOTY4NzUgMjg3LjQ0MTQwNiA2MjIuMTA1NDY5IDMwMS42Njc5NjkgNjA5LjE0ODQzOCAzMDkuODA0Njg4IEwgMjgxLjI0MjE4OCA1MTUuNjk1MzEyIEMgMjYzLjU1NDY4OCA1MjYuODA0Njg4IDI1Mi44MjAzMTIgNTQ2LjIyMjY1NiAyNTIuODIwMzEyIDU2Ny4xMDkzNzUgQyAyNTIuODI0MjE5IDYwMS44NzEwOTQgMjgxLjAwMzkwNiA2MzAuMDUwNzgxIDMxNS43Njk1MzEgNjMwLjA1MDc4MSBaIE0gMzE1Ljc2OTUzMSA2MzAuMDUwNzgxICIvPgo8cGF0aCBzdHlsZT0iIHN0cm9rZTpub25lO2ZpbGwtcnVsZTpub256ZXJvO2ZpbGw6dXJsKCNyYWRpYWwyKTsiIGQ9Ik0gMzE1Ljc2OTUzMSA2MzAuMDUwNzgxIEwgNTM2LjIxODc1IDYzMC4wNTA3ODEgQyA1ODcuOTk2MDk0IDYzMC4wNTA3ODEgNjI5Ljk2ODc1IDU4OC4wNzgxMjUgNjI5Ljk2ODc1IDUzNi4zMDA3ODEgTCA2MjkuOTY4NzUgMjcyLjE0MDYyNSBDIDYyOS45Njg3NSAyODcuNDQxNDA2IDYyMi4xMDU0NjkgMzAxLjY2Nzk2OSA2MDkuMTQ4NDM4IDMwOS44MDQ2ODggTCAyODEuMjQyMTg4IDUxNS42OTUzMTIgQyAyNjMuNTU0Njg4IDUyNi44MDQ2ODggMjUyLjgyMDMxMiA1NDYuMjIyNjU2IDI1Mi44MjAzMTIgNTY3LjEwOTM3NSBDIDI1Mi44MjQyMTkgNjAxLjg3MTA5NCAyODEuMDAzOTA2IDYzMC4wNTA3ODEgMzE1Ljc2OTUzMSA2MzAuMDUwNzgxIFogTSAzMTUuNzY5NTMxIDYzMC4wNTA3ODEgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI3JhZGlhbDMpOyIgZD0iTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgTCAxODMuNzM4MjgxIDYzMC4wMzUxNTYgQyAxMzEuOTYwOTM4IDYzMC4wMzUxNTYgODkuOTg4MjgxIDU4OC4wNjI1IDg5Ljk4ODI4MSA1MzYuMjg1MTU2IEwgODkuOTg4MjgxIDI3MS45NDUzMTIgQyA4OS45ODgyODEgMjg3LjIxODc1IDk3LjgyNDIxOSAzMDEuNDIxODc1IDExMC43NDIxODggMzA5LjU2NjQwNiBMIDQzOC4zMjQyMTkgNTE2LjA4NTkzOCBDIDQ1Ni4yNTc4MTIgNTI3LjM5MDYyNSA0NjcuMTMyODEyIDU0Ny4xMTMyODEgNDY3LjEzMjgxMiA1NjguMzEyNSBDIDQ2Ny4xMjg5MDYgNjAyLjQwMjM0NCA0MzkuNDkyMTg4IDYzMC4wMzUxNTYgNDA1LjQwMjM0NCA2MzAuMDM1MTU2IFogTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjYpOyIgZD0iTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgTCAxODMuNzM4MjgxIDYzMC4wMzUxNTYgQyAxMzEuOTYwOTM4IDYzMC4wMzUxNTYgODkuOTg4MjgxIDU4OC4wNjI1IDg5Ljk4ODI4MSA1MzYuMjg1MTU2IEwgODkuOTg4MjgxIDI3MS45NDUzMTIgQyA4OS45ODgyODEgMjg3LjIxODc1IDk3LjgyNDIxOSAzMDEuNDIxODc1IDExMC43NDIxODggMzA5LjU2NjQwNiBMIDQzOC4zMjQyMTkgNTE2LjA4NTkzOCBDIDQ1Ni4yNTc4MTIgNTI3LjM5MDYyNSA0NjcuMTMyODEyIDU0Ny4xMTMyODEgNDY3LjEzMjgxMiA1NjguMzEyNSBDIDQ2Ny4xMjg5MDYgNjAyLjQwMjM0NCA0MzkuNDkyMTg4IDYzMC4wMzUxNTYgNDA1LjQwMjM0NCA2MzAuMDM1MTU2IFogTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI3JhZGlhbDQpOyIgZD0iTSAxMDguNzUgMzQ1IEwgMjUxLjI1IDM0NSBDIDI3OC4xNzU3ODEgMzQ1IDMwMCAzNjYuODI0MjE5IDMwMCAzOTMuNzUgTCAzMDAgNTM2LjI1IEMgMzAwIDU2My4xNzU3ODEgMjc4LjE3NTc4MSA1ODUgMjUxLjI1IDU4NSBMIDEwOC43NSA1ODUgQyA4MS44MjQyMTkgNTg1IDYwIDU2My4xNzU3ODEgNjAgNTM2LjI1IEwgNjAgMzkzLjc1IEMgNjAgMzY2LjgyNDIxOSA4MS44MjQyMTkgMzQ1IDEwOC43NSAzNDUgWiBNIDEwOC43NSAzNDUgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI3JhZGlhbDUpOyIgZD0iTSAxMDguNzUgMzQ1IEwgMjUxLjI1IDM0NSBDIDI3OC4xNzU3ODEgMzQ1IDMwMCAzNjYuODI0MjE5IDMwMCAzOTMuNzUgTCAzMDAgNTM2LjI1IEMgMzAwIDU2My4xNzU3ODEgMjc4LjE3NTc4MSA1ODUgMjUxLjI1IDU4NSBMIDEwOC43NSA1ODUgQyA4MS44MjQyMTkgNTg1IDYwIDU2My4xNzU3ODEgNjAgNTM2LjI1IEwgNjAgMzkzLjc1IEMgNjAgMzY2LjgyNDIxOSA4MS44MjQyMTkgMzQ1IDEwOC43NSAzNDUgWiBNIDEwOC43NSAzNDUgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDpyZ2IoMTAwJSwxMDAlLDEwMCUpO2ZpbGwtb3BhY2l0eToxOyIgZD0iTSAxNzkuMzg2NzE5IDUzNCBDIDE1OS41MzkwNjIgNTM0IDE0My4yNSA1MjcuNzg5MDYyIDEzMC41MTE3MTkgNTE1LjM3NSBDIDExNy43NzM0MzggNTAyLjk2MDkzOCAxMTEuNDAyMzQ0IDQ4Ni43NTc4MTIgMTExLjQwMjM0NCA0NjYuNzY5NTMxIEMgMTExLjQwMjM0NCA0NDUuNjYwMTU2IDExNy44NjcxODggNDI4LjU4OTg0NCAxMzAuNzk2ODc1IDQxNS41NTA3ODEgQyAxNDMuNzMwNDY5IDQwMi41MTU2MjUgMTYwLjY2MDE1NiAzOTYgMTgxLjU5Mzc1IDM5NiBDIDIwMS4zNzUgMzk2IDIxNy40NzI2NTYgNDAyLjIzODI4MSAyMjkuODkwNjI1IDQxNC43MTQ4NDQgQyAyNDIuMzc1IDQyNy4xOTE0MDYgMjQ4LjYxNzE4OCA0NDMuNjQ0NTMxIDI0OC42MTcxODggNDY0LjA2NjQwNiBDIDI0OC42MTcxODggNDg1LjA1MDc4MSAyNDIuMTQ4NDM4IDUwMS45NjQ4NDQgMjI5LjIxODc1IDUxNC44MTY0MDYgQyAyMTYuMzUxNTYyIDUyNy42MDU0NjkgMTk5Ljc0MjE4OCA1MzQgMTc5LjM4NjcxOSA1MzQgWiBNIDE3OS45NjA5MzggNTA3LjY0ODQzOCBDIDE5MC43NzczNDQgNTA3LjY0ODQzOCAxOTkuNDg0Mzc1IDUwMy45NTMxMjUgMjA2LjA3ODEyNSA0OTYuNTY2NDA2IEMgMjEyLjY3MTg3NSA0ODkuMTc5Njg4IDIxNS45Njg3NSA0NzguOTAyMzQ0IDIxNS45Njg3NSA0NjUuNzQyMTg4IEMgMjE1Ljk2ODc1IDQ1Mi4wMjM0MzggMjEyLjc2NTYyNSA0NDEuMzQ3NjU2IDIwNi4zNjcxODggNDMzLjcxMDkzOCBDIDE5OS45NjQ4NDQgNDI2LjA3NDIxOSAxOTEuNDE3OTY5IDQyMi4yNTc4MTIgMTgwLjczMDQ2OSA0MjIuMjU3ODEyIEMgMTY5LjcxODc1IDQyMi4yNTc4MTIgMTYwLjg1MTU2MiA0MjYuMTk5MjE5IDE1NC4xMzI4MTIgNDM0LjA4MjAzMSBDIDE0Ny40MTAxNTYgNDQxLjkwNjI1IDE0NC4wNTA3ODEgNDUyLjI3MzQzOCAxNDQuMDUwNzgxIDQ2NS4xODM1OTQgQyAxNDQuMDUwNzgxIDQ3OC4yODUxNTYgMTQ3LjQxMDE1NiA0ODguNjUyMzQ0IDE1NC4xMzI4MTIgNDk2LjI4NTE1NiBDIDE2MC44NTE1NjIgNTAzLjg1OTM3NSAxNjkuNDYwOTM4IDUwNy42NDg0MzggMTc5Ljk2MDkzOCA1MDcuNjQ4NDM4IFogTSAxNzkuOTYwOTM4IDUwNy42NDg0MzggIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDpyZ2IoMTAwJSwxMDAlLDEwMCUpO2ZpbGwtb3BhY2l0eToxOyIgZD0iTSAxNzkuMzMyMDMxIDUzNS44NDc2NTYgQyAxNTkuNTYyNSA1MzUuODQ3NjU2IDE0My4zMzIwMzEgNTI5LjQ3MjY1NiAxMzAuNjQwNjI1IDUxNi43MTg3NSBDIDExNy45NTMxMjUgNTAzLjk2NDg0NCAxMTEuNjA1NDY5IDQ4Ny4zMjAzMTIgMTExLjYwNTQ2OSA0NjYuNzg5MDYyIEMgMTExLjYwNTQ2OSA0NDUuMTA1NDY5IDExOC4wNDY4NzUgNDI3LjU3MDMxMiAxMzAuOTI5Njg4IDQxNC4xNzk2ODggQyAxNDMuODEyNSA0MDAuNzg1MTU2IDE2MC42Nzk2ODggMzk0LjA4OTg0NCAxODEuNTMxMjUgMzk0LjA4OTg0NCBDIDIwMS4yMzQzNzUgMzk0LjA4OTg0NCAyMTcuMjczNDM4IDQwMC41IDIyOS42NDQ1MzEgNDEzLjMxNjQwNiBDIDI0Mi4wODIwMzEgNDI2LjEzNjcxOSAyNDguMjk2ODc1IDQ0My4wMzUxNTYgMjQ4LjI5Njg3NSA0NjQuMDE1NjI1IEMgMjQ4LjI5Njg3NSA0ODUuNTY2NDA2IDI0MS44NTU0NjkgNTAyLjk0NTMxMiAyMjguOTc2NTYyIDUxNi4xNDQ1MzEgQyAyMTYuMTU2MjUgNTI5LjI4MTI1IDE5OS42MDkzNzUgNTM1Ljg0NzY1NiAxNzkuMzMyMDMxIDUzNS44NDc2NTYgWiBNIDE3OS45MDIzNDQgNTA4Ljc4MTI1IEMgMTkwLjY3OTY4OCA1MDguNzgxMjUgMTk5LjM1NTQ2OSA1MDQuOTg0Mzc1IDIwNS45MjE4NzUgNDk3LjM5ODQzOCBDIDIxMi40OTIxODggNDg5LjgwODU5NCAyMTUuNzczNDM4IDQ3OS4yNTM5MDYgMjE1Ljc3MzQzOCA0NjUuNzM0Mzc1IEMgMjE1Ljc3MzQzOCA0NTEuNjQwNjI1IDIxMi41ODU5MzggNDQwLjY3NTc4MSAyMDYuMjEwOTM4IDQzMi44MzIwMzEgQyAxOTkuODMyMDMxIDQyNC45ODgyODEgMTkxLjMyMDMxMiA0MjEuMDY2NDA2IDE4MC42NzE4NzUgNDIxLjA2NjQwNiBDIDE2OS42OTkyMTkgNDIxLjA2NjQwNiAxNjAuODY3MTg4IDQyNS4xMTMyODEgMTU0LjE3MTg3NSA0MzMuMjE0ODQ0IEMgMTQ3LjQ3NjU2MiA0NDEuMjQ2MDk0IDE0NC4xMjg5MDYgNDUxLjg5ODQzOCAxNDQuMTI4OTA2IDQ2NS4xNjAxNTYgQyAxNDQuMTI4OTA2IDQ3OC42MTcxODggMTQ3LjQ3NjU2MiA0ODkuMjY1NjI1IDE1NC4xNzE4NzUgNDk3LjEwOTM3NSBDIDE2MC44NjcxODggNTA0Ljg5MDYyNSAxNjkuNDQ1MzEyIDUwOC43ODEyNSAxNzkuOTAyMzQ0IDUwOC43ODEyNSBaIE0gMTc5LjkwMjM0NCA1MDguNzgxMjUgIi8+CjwvZz4KPC9zdmc+', slack: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTI3IDEyNyIgd2lkdGg9IjEyNyIgaGVpZ2h0PSIxMjciIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPHBhdGggZD0iTTI3LjIgODBjMCA3LjMtNS45IDEzLjItMTMuMiAxMy4yQzYuNyA5My4yLjggODcuMy44IDgwYzAtNy4zIDUuOS0xMy4yIDEzLjItMTMuMmgxMy4yVjgwem02LjYgMGMwLTcuMyA1LjktMTMuMiAxMy4yLTEzLjIgNy4zIDAgMTMuMiA1LjkgMTMuMiAxMy4ydjMzYzAgNy4zLTUuOSAxMy4yLTEzLjIgMTMuMi03LjMgMC0xMy4yLTUuOS0xMy4yLTEzLjJWODB6IiBmaWxsPSIjRTAxRTVBIi8+CiAgPHBhdGggZD0iTTQ3IDI3Yy03LjMgMC0xMy4yLTUuOS0xMy4yLTEzLjJDMzMuOCA2LjUgMzkuNy42IDQ3IC42YzcuMyAwIDEzLjIgNS45IDEzLjIgMTMuMlYyN0g0N3ptMCA2LjdjNy4zIDAgMTMuMiA1LjkgMTMuMiAxMy4yIDAgNy4zLTUuOSAxMy4yLTEzLjIgMTMuMkgxMy45QzYuNiA2MC4xLjcgNTQuMi43IDQ2LjljMC03LjMgNS45LTEzLjIgMTMuMi0xMy4ySDQ3eiIgZmlsbD0iIzM2QzVGMCIvPgogIDxwYXRoIGQ9Ik05OS45IDQ2LjljMC03LjMgNS45LTEzLjIgMTMuMi0xMy4yIDcuMyAwIDEzLjIgNS45IDEzLjIgMTMuMiAwIDcuMy01LjkgMTMuMi0xMy4yIDEzLjJIOTkuOVY0Ni45em0tNi42IDBjMCA3LjMtNS45IDEzLjItMTMuMiAxMy4yLTcuMyAwLTEzLjItNS45LTEzLjItMTMuMlYxMy44QzY2LjkgNi41IDcyLjguNiA4MC4xLjZjNy4zIDAgMTMuMiA1LjkgMTMuMiAxMy4ydjMzLjF6IiBmaWxsPSIjMkVCNjdEIi8+CiAgPHBhdGggZD0iTTgwLjEgOTkuOGM3LjMgMCAxMy4yIDUuOSAxMy4yIDEzLjIgMCA3LjMtNS45IDEzLjItMTMuMiAxMy4yLTcuMyAwLTEzLjItNS45LTEzLjItMTMuMlY5OS44aDEzLjJ6bTAtNi42Yy03LjMgMC0xMy4yLTUuOS0xMy4yLTEzLjIgMC03LjMgNS45LTEzLjIgMTMuMi0xMy4yaDMzLjFjNy4zIDAgMTMuMiA1LjkgMTMuMiAxMy4yIDAgNy4zLTUuOSAxMy4yLTEzLjIgMTMuMkg4MC4xeiIgZmlsbD0iI0VDQjIyRSIvPgo8L3N2Zz4K' };
const OB_FX_GEAR = false;  // the settings icon on the list header (2 Dec: "Remove this settings from here"); Settings › Obligations stays
const OB_SEED_V = 15;  // 10 (1 Dec): evidence found in Outlook and Slack, more than one clause per document
// was 9;   // 8 (1 Dec): teams as owners, Word sources
/* the demo's today: the seed's dates are written against it */
const OB_NOW = new Date(2026, 10, 26, 9, 30);
MX.obligations = { open: null, tab: 'overview', list: { tab: 'open', find: '', sort: { key: 'due', dir: 1 } } };

MX_ST.obl = {
  open:     { label: 'Open',        color: '#9A968E', svg: MX_RING },
  progress: { label: 'In progress', color: '#C28A1E', svg: MX_HALF },
  met:      { label: 'Met',         color: '#3A8457', svg: MX_DONE },
  waived:   { label: 'Waived',      color: '#B5B0A7', svg: MX_CANCEL },
};
const OB_RISK = { high: { label: 'High', n: 3 }, medium: { label: 'Medium', n: 2 }, low: { label: 'Low', n: 1 } };
const OB_ORDER = { risk: { high: 0, medium: 1, low: 2 }, status: { open: 0, progress: 1, met: 2, waived: 3 } };

/* V1 tracks; V2 also resolves. #obligations/v1 or V on an Obligations page switches; each keeps its own address */
const obV = () => state.obV === 1 ? 1 : 2;

/* ── data ─────────────────────────────────────────────────────── */
function obData() {
  if (!state.ob || state.obSeedV !== OB_SEED_V) {
    state.ob = { items: structuredClone(OB_SEED), read: [], log: {}, next: 2300 };
    state.obSeedV = OB_SEED_V; save();
  }
  return state.ob;
}
const obAll = () => obData().items;
const obFind = (id) => obAll().find(o => o.id === id) || null;
const obContract = (id) => OB_CONTRACTS.find(c => c.id === id) || OB_PENDING.find(c => c.id === id) || null;
const obOpenish = (o) => o.status === 'open' || o.status === 'progress';
const obIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const obDate = (iso, year) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year || !iso.startsWith('2026') ? { year: 'numeric' } : {}) }).replace('Sept', 'Sep');
const obLong = (iso) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const obDays = (iso) => Math.round((new Date(iso + 'T12:00') - new Date(OB_NOW.getFullYear(), OB_NOW.getMonth(), OB_NOW.getDate(), 12)) / 864e5);
const obAdd = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return obIso(d); };
const obToday = () => obIso(OB_NOW);
const obRole = (n) => OB_PEOPLE.find(p => p.name === n)?.role || '';
function obLog(o, who, what) { ((obData().log[o.id] ||= [])).push([obToday(), who, what, Date.now()]); save(); }
/* every document an obligation comes from: the governing one first, then any others (o.also) */
/* one contract per obligation (4 Dec, Rohan): other clauses of the same contract stay, other contracts drop */
const OB_ONE_CONTRACT = true;
const obSources = (o) => [{ contract: o.contract, clause: o.clause }, ...(o.also || []).filter(a => !OB_ONE_CONTRACT || a.contract === o.contract)];
const obClause = (o) => obContract(o.contract)?.clauses.find(c => c.no === o.clause) || null;
const obRef = (no) => /^Sch/.test(no) ? no.replace(/^Sch\.?\s*/, 'Schedule ') : `clause ${no}`;

/* the due date the way you would say it */
function obDueText(o) {
  if (!o.due) { const w = o.when || '';
    return { t: /^(Until|For the|From)/.test(w) ? 'Ongoing' : /after the agreement ends/.test(w) ? 'At the end' : /hours|before any|weeks/.test(w) ? 'When triggered' : 'No date', cls: 'is-quiet', tip: w }; }
  const n = obDays(o.due), done = !obOpenish(o);
  if (done) return { t: obDate(o.due), cls: 'is-done', tip: obLong(o.due) };
  if (n < 0) return { t: n === -1 ? '1 day late' : `${-n} days late`, cls: 'is-late', tip: `Was due ${obLong(o.due)}` };
  if (n === 0) return { t: 'Today', cls: 'is-soon', tip: obLong(o.due) };
  if (n === 1) return { t: 'Tomorrow', cls: 'is-soon', tip: obLong(o.due) };
  if (n <= 14) return { t: `In ${n} days`, cls: 'is-soon', tip: obLong(o.due) };
  return { t: obDate(o.due), cls: '', tip: obLong(o.due) };
}
const obDue = (o) => { const d = obDueText(o); return h('span', { class: 'ob-due ' + d.cls, 'data-tip': d.tip }, d.t); };

/* risk as a mark you read across a column: three bars, filled to the level, and the word */
const OB_BARS = (n) => `<svg viewBox="0 0 14 12" aria-hidden="true">${[0, 1, 2].map(i => `<rect x="${i * 5}" y="${8 - i * 4}" width="3.4" height="${4 + i * 4}" rx="1" class="${i < n ? 'on' : ''}"/>`).join('')}</svg>`;
const obRisk = (o, tip = true) => h('span', { class: 'ob-risk', 'data-k': o.risk, 'data-tip': tip ? o.why : null },
  h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[o.risk].n) }), OB_RISK[o.risk].label);

/* the risk, changed where you see it: the bars and the word, a menu of the three levels (1 Dec).
   The why stays as the hover tip, since it is what the bars stand for. */
function obRiskBtn(o, after) {
  const paint = () => { btn.dataset.k = o.risk; btn.replaceChildren(h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[o.risk].n) }), OB_RISK[o.risk].label); };
  const btn = h('button', { class: 'ob-risk ob-risk-btn', type: 'button', 'data-tip': o.why || 'Change Risk', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onclick: (e) => {
      e.stopPropagation();
      pbWaysMenu(btn, 'ob-risk-' + o.id, Object.entries(OB_RISK).map(([k, r]) => ({ key: k, name: r.label, on: k === o.risk,
        icon: () => h('span', { class: 'ob-risk ob-risk--mark', 'data-k': k, html: OB_BARS(r.n) }) })), (k) => {
        if (k === o.risk) return;
        const was = o.risk; o.risk = k; save(); obLog(o, USER.name, `changed the risk from «${OB_RISK[was].label}» to «${OB_RISK[k].label}»`);
        paint(); btn.classList.remove('is-set'); void btn.offsetWidth; btn.classList.add('is-set');
        after?.(k);
      }, { keyboard: e.detail === 0, small: true });
    } });
  paint();
  return btn;
}

/* the owner, changed where you see it */
function obOwnerBtn(o, after) {
  const chev = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
  const btn = h('button', { class: 'mx-atty ob-owner' + (o.owner ? '' : ' is-none'), type: 'button', 'aria-haspopup': 'listbox', 'data-tip': 'Change Owner', 'aria-expanded': 'false',
    'aria-label': o.owner ? `Owner: ${o.owner}. Change` : 'Choose an owner',
    onclick: (e) => { e.stopPropagation(); obPeoplePick(btn, o.owner, set); } });
  const paint = () => btn.replaceChildren(...(o.owner ? [obFace(o.owner), h('span', { class: 'pb-owner-n' }, o.owner)] : [h('span', { class: 'mx-fpop-none pb-av ob-none-av', 'aria-hidden': 'true' }), h('span', { class: 'mx-atty-t' }, 'Unassigned')]),
    h('span', { class: 'mx-atty-chev', html: chev }));
  const set = (n) => {
    if (n === o.owner) return;
    const was = o.owner; o.owner = n; save();
    obLog(o, USER.name, !n ? `removed «${was}» as owner` : was ? `changed the owner from «${was}» to «${n}»` : `made «${n}» the owner`);
    btn.classList.toggle('is-none', !n); paint(); btn.classList.remove('is-set'); void btn.offsetWidth; btn.classList.add('is-set');
    after?.();
    pbToast(n ? `${o.id} is with ${n === USER.name ? 'you' : n}` : `${o.id} has no owner`, { label: 'Undo', run: () => { o.owner = was; save(); paint(); after?.(); } });
  };
  paint();
  return btn;
}
/* the owner picker: the same look as Intake's; people, then teams, names only (1 Dec: no role or members under a name) */
/* opts.lead: a first row in place of Unassigned, e.g. Assignee for a reminder (3 Dec); opts.ph: the search placeholder */
function obPeoplePick(anchor, current, set, opts = {}) {
  document.querySelector('.mx-ap')?.remove();
  const q = h('input', { class: 'mx-ap-q', type: 'text', placeholder: opts.ph || 'Give to a person or team…', 'aria-label': 'Search people and teams', autocomplete: 'off' });
  const list = h('div', { class: 'mx-ap-list', role: 'listbox' });
  const pop = h('div', { class: 'mx-ap ob-ap', role: 'dialog', 'aria-label': 'Choose an owner' },
    h('div', { class: 'mx-ap-head' }, h('span', { class: 'mx-ap-glass', html: PB_SVG.search }), q), list);
  const close = () => { pop.remove(); anchor.setAttribute('aria-expanded', 'false'); removeEventListener('mousedown', out, true); removeEventListener('keydown', key, true); };
  const out = (e) => { if (!pop.contains(e.target)) close(); };
  let rows = [], at = 0;
  const mark = () => rows.forEach((r, i) => r.classList.toggle('is-at', i === at));
  const paint = () => {
    const t = q.value.trim().toLowerCase();
    const ps = [...OB_PEOPLE].sort((a, b) => (b.name === USER.name) - (a.name === USER.name)).filter(p => !t || (p.name + ' ' + p.role).toLowerCase().includes(t));
    /* Unassigned first, then you, then the rest (house order) */
    const L = opts.lead;
    rows = [...(L && (!t || L.label.toLowerCase().includes(t)) ? [h('button', { class: 'mx-ap-row ob-ap-lead' + (current === L.value ? ' is-on' : ''), type: 'button', onclick: () => { close(); set(L.value); } },
      h('span', { class: 'mx-ap-av ob-ap-role', 'aria-hidden': 'true', html: MI(GLYPHS.person) }), h('span', { class: 'mx-ap-t' }, h('span', { class: 'mx-ap-n' }, L.label)))]
      : !L && current && !t ? [h('button', { class: 'mx-ap-row ob-ap-none', type: 'button', onclick: () => { close(); set(null); } },
      h('span', { class: 'mx-fpop-none mx-ap-av', 'aria-hidden': 'true' }), h('span', { class: 'mx-ap-t' }, h('span', { class: 'mx-ap-n' }, 'Unassigned')))] : []),
      ...ps.map(p => h('button', { class: 'mx-ap-row' + (p.name === current ? ' is-on' : ''), type: 'button', role: 'option', 'aria-selected': String(p.name === current),
      onclick: () => { close(); set(p.name); } },
      mxFace(p.name, 'pb-av mx-ap-av'),
      h('span', { class: 'mx-ap-t' }, h('span', { class: 'mx-ap-n' }, p.name, p.name === USER.name ? h('span', { class: 'mx-ap-you' }, 'You') : null))))];
    const ts = OB_TEAMS.filter(x => !t || (x.name + ' ' + x.members.join(' ')).toLowerCase().includes(t));
    const teamRows = ts.map(x => h('button', { class: 'mx-ap-row' + (x.name === current ? ' is-on' : ''), type: 'button', role: 'option', 'aria-selected': String(x.name === current),
      onclick: () => { close(); set(x.name); } },
      obFace(x.name, 'pb-av mx-ap-av'),
      h('span', { class: 'mx-ap-t' }, h('span', { class: 'mx-ap-n' }, x.name))));
    const sec = (label) => h('div', { class: 'ob-ap-sec' }, label);
    const head = rows.length - ps.length;
    const people = rows.slice(head);
    rows = [...rows, ...teamRows];
    rows.forEach((r, i) => { r.onmousemove = () => { at = i; mark(); }; });
    list.replaceChildren(...rows.slice(0, head), ...(people.length ? [sec('People'), ...people] : []), ...(teamRows.length ? [sec('Teams'), ...teamRows] : []));
    at = 0; mark();
  };
  const key = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); rows[at]?.click(); }
  };
  q.oninput = paint; paint();
  document.body.append(pop); anchor.setAttribute('aria-expanded', 'true');
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.min(r.left, innerWidth - pop.offsetWidth - 12) + 'px';
  pop.style.top = (r.bottom + pop.offsetHeight + 12 > innerHeight ? r.top - pop.offsetHeight - 6 : r.bottom + 6) + 'px';
  setTimeout(() => { addEventListener('mousedown', out, true); addEventListener('keydown', key, true); q.focus(); }, 0);
}

/* the status, changed where you see it; Met and Waived keep who and when */
function obStatusBtn(o, after) {
  let prev = o.status;   /* mxStatusBtn sets the new status first: keep the one it replaces for the log */
  return mxStatusBtn('obl', o, (k) => {
    if (k === 'met' && !o.met) o.met = { by: USER.name, at: obToday(), evidence: null, note: null };
    if (k === 'waived' && !o.waived) o.waived = { by: USER.name, at: obToday(), reason: null };
    if (k === 'open' || k === 'progress') { delete o.met; delete o.waived; }
    save(); obLog(o, USER.name, `changed the status from «${MX_ST.obl[prev].label}» to «${MX_ST.obl[k].label}»`); prev = k; after?.(k);
  });
}

/* ── the hover card, as in Pipelines (1 Dec): a short wait, then a card under the cell with the detail;
   it stays while the pointer is on it and goes on scroll, click or leave ── */
let obHcEl = null, obHcT = 0;
function obHover(el, render) {
  el.addEventListener('mouseenter', () => { clearTimeout(obHcT); if (obHcEl && obHcEl._for === el) return; obHcT = setTimeout(() => obHcShow(el, render), 200); });
  el.addEventListener('mouseleave', () => { clearTimeout(obHcT); obHcT = setTimeout(obHcHide, 160); });
  el.addEventListener('mousedown', () => { clearTimeout(obHcT); obHcHide(); });
  return el;
}
function obHcShow(el, render) {
  if (!el.isConnected || document.querySelector('.menu, .mx-ap')) return;
  obHcHide();
  const card = h('div', { class: 'ob-hc', role: 'tooltip' }, ...[].concat(render()).filter(Boolean));
  card._for = el;
  card.addEventListener('mouseenter', () => clearTimeout(obHcT));
  card.addEventListener('mouseleave', () => { clearTimeout(obHcT); obHcT = setTimeout(obHcHide, 160); });
  document.body.append(card);
  const r = el.getBoundingClientRect(), w = card.offsetWidth, hh = card.offsetHeight;
  let top = r.bottom + 8;
  if (top + hh > innerHeight - 12) top = Math.max(12, r.top - hh - 8);
  card.style.top = top + 'px';
  card.style.left = Math.max(12, Math.min(r.left - 4, innerWidth - w - 12)) + 'px';
  requestAnimationFrame(() => card.classList.add('is-in'));
  obHcEl = card;
}
function obHcHide() { obHcEl?.remove(); obHcEl = null; }
addEventListener('scroll', obHcHide, true);
addEventListener('hashchange', obHcHide);

/* the sentence in a clause that makes the obligation: o.quote when the seed names it, else the first sentence that binds
   someone ("will", "must", "shall"), else the whole clause (1 Dec) */
const obBinding = (text, o) => o?.quote && text.includes(o.quote) ? o.quote
  : (text.match(/[^.]+?(?:\([^)]*\)[^.]*?)*\.(?=\s|$)/g) || [text]).map(x => x.trim()).find(x => /\b(will|must|shall|may not|agrees? to)\b/i.test(x)) || text;
function obHilite(text, o) {
  const q = obBinding(text, o);
  const i = text.indexOf(q);
  if (i < 0) return [text];
  return [text.slice(0, i), h('mark', { class: 'ob-ev-hi' }, q), text.slice(i + q.length)];
}
/* one source as an evidence card, in the shape of a quoted email: the file's mark, who it is with, the kind and the date,
   then the document and clause, then the clause with the binding sentence marked */
function obEvidence(o, s, first) {
  const c = obContract(s.contract), cl = c.clauses.find(q => q.no === s.clause);
  return h('div', { class: 'ob-ev' },
    h('div', { class: 'ob-ev-top' }, h('img', { class: 'ob-ev-ic', src: obFileArt(c.file), alt: '' }),
      h('span', { class: 'ob-ev-who' }, c.party), h('span', { class: 'ob-ev-date' }, c.signed)),   // name and date (1 Dec, Rohan): the kind dropped
    cl ? h('p', { class: 'ob-ev-t' }, ...obHilite(cl.text, first ? o : null)) : h('p', { class: 'ob-ev-t ob-faint' }, 'Added by hand, so there is no clause.'));
}

/* the source, with its card: the signed document and the sentence this obligation was read from */
function obSourceCell(x) {
  const c = obContract(x.contract);
  const cell = h('span', { class: 'ob-src ob-src-hov' }, h('img', { class: 'ob-src-ic', src: obFileArt(c.file), alt: '' }), h('span', { class: 'ob-src-n' }, c.short),
    !OB_ONE_CONTRACT && x.also?.length ? h('span', { class: 'ob-src-more' }, '+' + x.also.length) : null);
  return obHover(cell, () => {
    const srcs = OB_ONE_CONTRACT ? obSources(x).slice(0, 1) : obSources(x);
    /* the clauses only; why one governs stays on the obligation's page (1 Dec, Rohan: remove from the card) */
    return srcs.map((s, i) => obEvidence(x, s, i === 0));
  });
}

/* the type, changed where you see it: the grey mark and the word, a menu of the ten types (1 Dec) */
function obTypeBtn(o, after) {
  const paint = () => btn.replaceChildren(obTypeIc(o.type), h('span', { class: 'ob-type-n' }, o.type));
  const btn = h('button', { class: 'ob-type ob-type-btn', type: 'button', 'data-tip': 'Change Type', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onclick: (e) => {
      e.stopPropagation();
      pbWaysMenu(btn, 'ob-type-' + o.id, OB_TYPES.map(t => ({ key: t, name: t, on: t === o.type, icon: () => obTypeIc(t) })), (t) => {
        if (t === o.type) return;
        const was = o.type; o.type = t; save(); obLog(o, USER.name, `changed the type from «${was}» to «${t}»`);
        paint(); btn.classList.remove('is-set'); void btn.offsetWidth; btn.classList.add('is-set');
        after?.(t);
      }, { keyboard: e.detail === 0, small: true });
    } });
  paint();
  return btn;
}

/* ── the list ─────────────────────────────────────────────────── */
/* ── the list ─────────────────────────────────────────────────── */
function obligationsView() {
  const o = MX.obligations.open;
  if (o === 'v1' || o === 'v2') { state.obV = o === 'v1' ? 1 : 2; save(); MX.obligations.open = null; }
  if (o === 'empty') return obEmptyPage();
  if (MX.obligations.open !== MX.obligations.lastId) { MX.obligations.tab = 'overview'; MX.obligations.lastId = MX.obligations.open; }
  const item = MX.obligations.open && obFind(MX.obligations.open);
  if (MX.obligations.open && !item) return obMissing(MX.obligations.open);
  return item ? obPage(item) : obList();
}

const OB_DUE_BUCKETS = ['Overdue', 'This week', 'Next 30 days', 'Later', 'No date'];
const obDueBucket = (x) => { if (!x.due) return 'No date'; const n = obDays(x.due);
  return n < 0 && obOpenish(x) ? 'Overdue' : n <= 7 ? 'This week' : n <= 30 ? 'Next 30 days' : 'Later'; };
/* the row's hover action says what the card's first button says (review round 1) */
/* the row's hover button is off for now (1 Dec, Rohan): the row opens the obligation; true brings it back */
const OB_ROW_CTA = false;
const OB_ACT_CTA = { renewal: 'Decide', deliver: 'Review & Send', pay: 'Mark as Paid', chase: 'Review Reminder', ongoing: 'Confirm', manual: 'Mark as Met' };
const obOpen = (id) => { MX.obligations.tab = 'overview'; mxOpen('obligations', id); };

function obList() {
  const st = MX.obligations.list;
  const d = obData();
  /* while Clavia reads a contract, one quiet row says so under To Check */
  const all = () => d.reading ? [{ id: 'reading', pending: true, check: true, title: `Reading ${obContract(d.reading).name}…`, contract: d.reading, type: '', risk: 'low', status: 'open', due: null, when: '' }, ...d.items] : d.items;
  const soon = (o) => obOpenish(o) && o.due && obDays(o.due) >= 0 && obDays(o.due) <= 30;
  const late = (o) => obOpenish(o) && o.due && obDays(o.due) < 0;
  const real = (f) => (x) => !x.pending && f(x);
  const TABS = [{ k: 'open', label: 'Open', in: real(obOpenish) }, { k: 'soon', label: 'Due in 30 Days', in: real(soon) }, { k: 'late', label: 'Overdue', in: real(late) },
    { k: 'mine', label: 'Assigned to Me', in: real((x) => obOpenish(x) && x.owner === USER.name) }];
  /* what Clavia found and nobody has checked yet gets its own tab while there is any */
  const tabs = () => all().some(x => x.check) || (typeof OBI_LIST !== 'undefined' && OBI_LIST && obiRunning()) ? [...TABS, { k: 'check', label: 'To Check', in: (x) => !!x.check }] : TABS;
  const person = (v) => v ? obFace(v, 'pb-av mx-fpop-av') : h('span', { class: 'mx-fpop-none mx-fpop-av', 'aria-hidden': 'true' });
  const stMark = (v) => { const k = Object.keys(MX_ST.obl).find(k => MX_ST.obl[k].label === v); return k ? h('span', { class: 'mx-st-mi mx-fpop-st', style: `color:${MX_ST.obl[k].color}`, html: MX_ST.obl[k].svg }) : null; };
  const rkMark = (v) => { const k = Object.keys(OB_RISK).find(k => OB_RISK[k].label === v); return k ? h('span', { class: 'ob-risk ob-risk--mark', 'data-k': k, html: OB_BARS(OB_RISK[k].n) }) : null; };
  const FILTERS = [
    { key: 'type', label: 'Type', of: (x) => x.type, order: (v) => OB_TYPES.indexOf(v), mark: (v) => obTypeIc(v) },
    { key: 'cp', label: 'Counterparty', of: (x) => obContract(x.contract).cp },
    /* no Contract filter (2 Dec: "not needed"); Group By Contract stays */
    { key: 'owner', label: 'Owner', of: (x) => x.owner || '', none: 'Unassigned', mark: person, label_of: (v) => v === USER.name ? `${v} (You)` : v,
      order: (v) => !v ? -2 : v === USER.name ? -1 : 0 },
    { key: 'risk', label: 'Risk', of: (x) => OB_RISK[x.risk].label, order: (v) => ['High', 'Medium', 'Low'].indexOf(v), mark: rkMark },
    { key: 'status', label: 'Status', of: (x) => MX_ST.obl[x.status].label, order: (v) => Object.values(MX_ST.obl).map(s => s.label).indexOf(v), mark: stMark,
      /* Met or Waived can only show under All: choosing one there moves the view (review round 2) */
      test: (v, x) => { if ((v === 'Met' || v === 'Waived') && ['open', 'soon', 'late', 'mine'].includes(st.tab)) st.tab = 'all'; return MX_ST.obl[x.status].label === v; } },
    { key: 'by', label: 'Responsible Party', of: (x) => x.by === 'us' ? OB_ORG.name : 'Counterparty', order: (v) => v === OB_ORG.name ? 0 : 1, mark: (v) => obParty({ by: v === OB_ORG.name ? 'us' : 'them' }).firstChild },
    /* due, in the buckets a GC thinks in (the same idea as Intake's Due dropdown) */
    { key: 'due', label: 'Due date', fixed: OB_DUE_BUCKETS, order: (v) => OB_DUE_BUCKETS.indexOf(v), of: (x) => obDueBucket(x) },
  ];
  const quiet = () => h('span', {});
  const COLS = [
    /* the reference people quote in an email or a chat ("OB-2163 is late"), first as in Intake (1 Dec) */
    { key: 'id', label: 'ID', track: 'minmax(68px, .5fr)', cell: (x) => x.pending ? quiet() : h('span', { class: 'mx-req-id ob-id' }, x.id) },
    { key: 'title', label: 'Obligation', fitLead: true, fitMin: 300, track: 'minmax(160px, 2.6fr)', cell: (x) => x.pending
      ? h('span', { class: 'ob-row-t is-pending' }, h('span', { class: 'ob-spin', 'aria-hidden': 'true' }), h('span', { class: 'pb-row-name ob-row-name' }, x.title))
      : h('span', { class: 'ob-row-t' }, h('span', { class: 'pb-row-name ob-row-name' }, x.title),
        x.check && st.tab !== 'check' ? h('span', { class: 'ob-check-tag', 'data-tip': 'Found by Clavia. Check it against the clause' }, 'To check') : null) },
    /* the signed document it was read from: its PDF mark and name (1 Dec) */
    { key: 'contract', label: 'Contract', fitMin: 140, track: 'minmax(150px, 2fr)', cell: (x) => x.pending ? quiet() : obSourceCell(x) },
    { key: 'cp', label: 'Counterparty', fitMin: 110, track: 'minmax(112px, 1fr)', cell: (x) => x.pending ? quiet() : obCp(obContract(x.contract).cp, true) },
    /* Responsible party (1 Dec): Us or the Counterparty, each with its mark */
    { key: 'by', label: 'Responsible Party', track: 'minmax(124px, .9fr)', cell: (x) => x.pending ? quiet() : obParty(x, true) },
    { key: 'type', label: 'Type', track: 'minmax(132px, 1.15fr)', cell: (x) => x.pending ? quiet() : obTypeBtn(x, () => setTimeout(t.paint, 420)) },
    { key: 'due', label: 'Due date', track: 'minmax(100px, .9fr)', cell: (x) => x.pending ? quiet() : obDue(x) },
    { key: 'owner', label: 'Owner', fitMin: 120, track: 'minmax(150px, 1.2fr)', cell: (x) => x.pending ? quiet() : obOwnerBtn(x, () => setTimeout(t.paint, 420)) },
    { key: 'risk', label: 'Risk', track: 'minmax(80px, .7fr)', cell: (x) => x.pending ? quiet() : obRiskBtn(x, () => setTimeout(t.paint, 420)) },
    { key: 'status', label: 'Status', track: 'minmax(96px, .9fr)', cell: (x) => x.pending ? quiet() : obStatusBtn(x, () => setTimeout(t.paint, 420)) },
    { key: 'every', label: 'Trigger', off: true, track: 'minmax(84px, .7fr)', cell: (x) => x.pending ? quiet() : obEvery(x) },
    { key: 'amount', label: 'Amount', off: true, num: true, track: 'minmax(88px, .7fr)', cell: (x) => x.pending ? quiet() : x.amount ? x.amount : h('span', { class: 'mx-none' }, '—') },
  ];
  const tHold = {};
  const t = mxTable({
    label: OB_NAME, st, allLabel: 'All', allLast: true,
    empty: 'Nothing open. Every obligation is met or waived.',
    grid: '', columns: COLS, columnsKey: 'obligations-src3',   // new key (1 Dec): Contract and Counterparty are on by default, so saved column sets start fresh
    /* V2 needs room for the row's next step; V1 keeps the narrow ⋯ column */
    actW: OB_ROW_CTA && obV() === 2 ? '120px' : '32px',   // fitted like every other list (1 Dec): equal gaps between columns
    tabs, tabOf: () => 'open',
    /* Intake's bar (26 Nov): the view as a dropdown, then the fields that matter as dropdowns, "+ Add" for the rest */
    drops: ['status', 'owner', 'risk', 'type', 'due'], more: ['cp', 'contract', 'by'],
    items: all,
    text: (x) => [x.id, x.title, x.type, obContract(x.contract).cp, ...obSources(x).map(a => obContract(a.contract).short), x.owner, x.summary].join(' '),
    filters: FILTERS,
    groups: [
      { key: 'cp', label: 'Counterparty', of: (x) => obContract(x.contract).cp },
      { key: 'type', label: 'Type', of: (x) => x.type, order: (v) => OB_TYPES.indexOf(v), mark: (v) => obTypeIc(v) },
      { key: 'status', label: 'Status', of: (x) => x.status, order: (v) => OB_ORDER.status[v], label_of: (v) => MX_ST.obl[v].label,
        mark: (v) => h('span', { class: 'mx-st-mi ob-grp-st', style: `color:${MX_ST.obl[v].color}`, html: MX_ST.obl[v].svg }) },
      { key: 'risk', label: 'Risk', of: (x) => x.risk, order: (v) => OB_ORDER.risk[v], label_of: (v) => OB_RISK[v].label,
        mark: (v) => h('span', { class: 'ob-risk ob-risk--mark', 'data-k': v, html: OB_BARS(OB_RISK[v].n) }) },
      { key: 'owner', label: 'Owner', of: (x) => x.owner || '', label_of: (v) => v || 'Unassigned', order: (v) => !v ? 99 : v === USER.name ? -1 : 0,
        mark: (v) => v ? obFace(v, 'pb-av ob-grp-av') : null },
      { key: 'contract', label: 'Contract', of: (x) => obContract(x.contract).name,
        order: (v) => OBI_LIST && st.tab === 'check' ? obiOrder(v) : 0, mark: (v) => { const c = [...OB_CONTRACTS, ...OB_PENDING].find(y => y.name === v); return c ? h('img', { class: 'ob-grp-file', src: obFileArt(c.file), alt: '' }) : null; } },
      { key: 'by', label: 'Responsible Party', of: (x) => x.by, label_of: (v) => v === 'us' ? OB_ORG.name : 'Counterparty', order: (v) => v === 'us' ? 0 : 1, mark: (v) => obParty({ by: v }).firstChild },
    ],
    val: (x, k) => x.pending ? '' : k === 'due' ? (x.due || '9999') : k === 'risk' ? OB_ORDER.risk[x.risk] : k === 'status' ? OB_ORDER.status[x.status]
      : k === 'cp' ? obContract(x.contract).cp.toLowerCase() : k === 'contract' ? obContract(x.contract).short.toLowerCase()
      : k === 'amount' ? Number(String(x.amount || '0').replace(/[^\d]/g, '')) : String(x[k] || '~').toLowerCase(),
    open: (x) => { if (!x.pending) obOpen(x.id); },
    /* 7 Dec, imports at scale: on To Check, boxes on rows and groups, Looks Right and Change Owner in the bulk bar,
       a row with the import's progress above the rows and the contracts with nothing to check after them */
    select: typeof OBI_LIST !== 'undefined' && OBI_LIST,
    bulkOk: () => OBI_LIST && st.tab === 'check' ? /^Remove$/ : null,
    bulkActs: (items, done) => OBI_LIST ? obiBulk(items, done, t) : [],
    groupCount: (v, its) => OBI_LIST && st.tab === 'check' && st.group === 'contract' ? `${its.length} to check` : String(its.length),
    lead: () => { if (!OBI_LIST) return null; tHold.t?.el.classList.toggle('is-selectable', st.tab === 'check'); return obiLead(st); },
    tail: () => OBI_LIST ? obiTail(st) : null,
    /* V2: the prepared next step on hover, in the card's own words */
    rowAct: (x) => OB_ROW_CTA && !x.pending && obV() === 2 && obOpenish(x) && OB_ACT_CTA[x.act] && !(x.act === 'deliver' && x.due && obDays(x.due) > 14)
      ? h('button', { class: 'ob-row-cta', type: 'button', onclick: (e) => { e.stopPropagation(); MX.obligations.resolve = true; obOpen(x.id); } }, OB_ACT_CTA[x.act]) : null,
    menu: (x, row) => x.pending ? null : [
      { label: 'Open', icon: 'files', run: () => obOpen(x.id) },
      obOpenish(x) ? { label: 'Mark as Met', icon: 'use', run: () => obSetMet(x, null, () => t.paint()) } : { label: 'Reopen', icon: 'retry', run: () => obReopen(x, () => t.paint()) },
      obOpenish(x) ? { label: 'Waive…', icon: 'pause', run: () => obWaive(x, () => t.paint()) } : null,
      { rule: true },
      { label: 'Remove', icon: 'trash', danger: true, run: () => mxRemove(obAll(), x, row, 'obligation', (back) => back && t.paint()) },
    ],
  });
  t.el.classList.add('ob-list');
  tHold.t = t; t.el.classList.toggle('is-selectable', !!(typeof OBI_LIST !== 'undefined' && OBI_LIST) && st.tab === 'check');
  if (typeof OBI !== 'undefined') OBI.t = t;
  if (obV() === 2) t.el.classList.add('is-v2');
  return mxListPage(OB_NAME, obHeadCtas(t), t.el);
}

/* the header: add obligations from a signed contract, or one by hand */
function obHeadCtas(t) {
  return h('div', { class: 'mx-head-ctas' },
    /* what Clavia tracks and how, in Settings (1 Dec) */
    OB_FX_GEAR && typeof OBS_ON !== 'undefined' && OBS_ON ? h('button', { class: 'pbv-icon mx-rules-btn', type: 'button', 'aria-label': 'Obligation settings', 'data-tip': 'Obligation Settings', html: MI(GLYPHS.gear), onclick: () => stGo('ob-rules') }) : null,
    mxCta('Add Obligations', (btn, keyboard) => pbWaysMenu(btn, 'ob-add', [
      { key: 'contract', name: 'From a signed contract', desc: 'Clavia reads it and lists every obligation, with the clause each one comes from.',
        icon: () => quillEl('static', { cls: 'pb-way-quill' }) },
      { key: 'hand', name: 'Add one by hand', desc: 'For something agreed by email under one of our contracts.',
        icon: () => { const w = h('span', { html: MX_FORM_IC }); return w.firstChild; } },
    ], (k) => k === 'contract' ? obPickContract(btn, t) : obNewForm(t), { keyboard }), true));
}

/* signed contracts in the Vault that have not been read yet */
function obPickContract(anchor, t) {
  const d = obData();
  const left = OB_PENDING.filter(c => !d.read.includes(c.id));
  if (!left.length) return pbToast('Every signed contract in the Repository has been read');
  menu(anchor, left.map(c => ({ label: c.name, run: () => obReadContract(c, t) })));
}
function obReadContract(c, t) {
  const d = obData();
  /* the list goes to To Check at once, with a row saying what is being read */
  d.reading = c.id; save();
  MX.obligations.list.tab = 'check'; MX.obligations.list.group = null;
  if (MX.obligations.open === 'empty') MX.obligations.open = null;
  go('obligations');
  setTimeout(() => {
    const add = structuredClone(OB_PENDING_OBS.filter(o => o.contract === c.id));
    d.items.push(...add); d.read.push(c.id); d.reading = null;
    add.forEach(o => obLog(o, null, `found this in the executed agreement, ${obRef(o.clause)}`));
    save();
    MX.flash = add.map(o => o.id);
    if (state.view === 'obligations' && !MX.obligations.open) go('obligations');
    pbToast(`Found ${mxPlural(add.length, 'obligation')} in ${c.cp}’s agreement`, { label: 'Undo', run: () => {
      d.items = d.items.filter(o => !add.includes(o)); d.read = d.read.filter(x => x !== c.id); save(); go('obligations'); } });
  }, 2400);
}

/* a field that opens a menu: the same look as the inputs beside it */
function obPickField(value, options, onPick, render) {
  const chev = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
  const btn = h('button', { class: 'ob-f-in ob-f-pick', type: 'button', 'aria-haspopup': 'menu' });
  const paint = (v) => btn.replaceChildren(h('span', { class: 'ob-f-pick-v' }, ...(render ? [render(v)] : [String(v)])), h('span', { class: 'ob-f-pick-c', html: chev }));
  btn.onclick = (e) => { e.stopPropagation(); menu(btn, options.map(o => ({ label: o.label, run: () => { onPick(o.value); paint(o.value); } }))); };
  paint(value);
  return btn;
}

/* one by hand (1 Dec, after Rohan's reference): one column, the title and the two actions at the top, our fields in our words.
   Required: Obligation, Summary, Type, Contract. The clause links it to the signed text; the rest is how it is worked. */
function obNewForm(t) {
  const dim = h('div', { class: 'pb-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.mx-ap, .menu, .ob-cb-list:not([hidden])')) { e.stopPropagation(); close(); } };
  const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  const v = { contract: null, clause: null, type: null, by: 'us', every: null, owner: null, risk: 'medium' };
  const req = h('span', { class: 'ob-f-req', 'aria-hidden': 'true' }, '*');
  const field = (label, input, must) => h('div', { class: 'ob-f' }, h('span', { class: 'ob-f-l' }, label, must ? req.cloneNode(true) : null), input);
  const title = h('input', { class: 'ob-f-in', type: 'text', placeholder: 'What has to happen, e.g. Send Calder the 2027 price list' });
  const sum = h('textarea', { class: 'ob-f-in ob-f-ta', rows: '3', placeholder: 'What the contract asks for, by when, and what happens if it is missed' });
  const type = obPickField(null, OB_TYPES.map(x => ({ value: x, label: x })), (x) => { v.type = x; },
    (x) => x ? h('span', { class: 'ob-f-pick-v' }, obTypeIc(x), x) : h('span', { class: 'ob-faint' }, 'Choose a type'));

  /* the contract: type to search the signed contracts; the clause list follows the one picked */
  const ctIn = h('input', { class: 'ob-f-in ob-cb-in', type: 'text', placeholder: 'Search signed contracts', autocomplete: 'off', 'aria-label': 'Contract' });
  const ctList = h('div', { class: 'ob-cb-list', role: 'listbox', hidden: true });
  const ctMark = h('span', { class: 'ob-cb-ic', html: PB_SVG.search });
  let at = 0;
  const paintList = () => {
    const q = ctIn.value.trim().toLowerCase(), hits = OB_CONTRACTS.filter(c => !q || (c.name + ' ' + c.party).toLowerCase().includes(q));
    at = Math.min(at, Math.max(0, hits.length - 1));
    ctList.replaceChildren(...(hits.length ? hits.map((c, i) => h('button', { class: 'ob-cb-row' + (i === at ? ' is-at' : ''), type: 'button', role: 'option',
      onmousedown: (e) => e.preventDefault(), onclick: () => pickCt(c), onmousemove: () => { at = i; [...ctList.children].forEach((r, n) => r.classList.toggle('is-at', n === at)); } },
      h('img', { class: 'ob-src-ic', src: obFileArt(c.file), alt: '' }), h('span', { class: 'ob-cb-n' }, c.name), h('span', { class: 'ob-cb-s' }, `Signed ${c.signed}`)))
      : [h('div', { class: 'ob-cb-none' }, 'No signed contract matches')]));
    ctList.hidden = false;
  };
  const pickCt = (c) => { v.contract = c.id; v.clause = null; ctIn.value = c.name; ctList.hidden = true;
    ctMark.innerHTML = ''; ctMark.replaceChildren(h('img', { class: 'ob-src-ic', src: obFileArt(c.file), alt: '' })); clauseF.replaceWith(clauseF = clauseField()); };
  ctIn.onfocus = () => { ctIn.select(); paintList(); };
  ctIn.oninput = () => { v.contract = null; ctMark.innerHTML = PB_SVG.search; at = 0; paintList(); };
  ctIn.onblur = () => setTimeout(() => { ctList.hidden = true; if (!v.contract) ctIn.value = ''; else ctIn.value = obContract(v.contract).name; }, 120);
  ctIn.onkeydown = (e) => { const rows = [...ctList.querySelectorAll('.ob-cb-row')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; rows.forEach((r, n) => r.classList.toggle('is-at', n === at)); }
    else if (e.key === 'Enter') { e.preventDefault(); rows[at]?.click(); }
    else if (e.key === 'Escape' && !ctList.hidden) { e.stopPropagation(); ctList.hidden = true; } };
  const ctBox = h('div', { class: 'ob-cb' }, ctMark, ctIn, ctList);
  const clauseField = () => {
    const c = v.contract && obContract(v.contract);
    const pick = c ? obPickField(null, [{ value: null, label: 'No clause' }, ...[...c.clauses].sort((a, b) => obNoCmp(a.no, b.no)).map(x => ({ value: x.no, label: `${obNoText(x.no)} · ${x.head}` }))],
      (x) => { v.clause = x; }, (x) => x ? `${obNoText(x)} · ${c.clauses.find(y => y.no === x).head}` : h('span', { class: 'ob-faint' }, 'No clause'))
      : h('button', { class: 'ob-f-in ob-f-pick', type: 'button', disabled: true }, h('span', { class: 'ob-faint' }, 'Choose the contract first'));
    return field('Clause', pick);
  };
  let clauseF = clauseField();

  const party = obPickField('us', [{ value: 'us', label: OB_ORG.name }, { value: 'them', label: 'Counterparty' }], (x) => { v.by = x; }, (x) => obParty({ by: x }));
  const every = obPickField(null, [{ value: null, label: 'One time' }, ...['Monthly', 'Quarterly', 'Yearly'].map(x => ({ value: x, label: x }))], (x) => { v.every = x; }, (x) => obEvery({ every: x }));
  const risk = obPickField(v.risk, Object.entries(OB_RISK).map(([k, r]) => ({ value: k, label: r.label })), (x) => { v.risk = x; },
    (x) => h('span', { class: 'ob-risk', 'data-k': x }, h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[x].n) }), OB_RISK[x].label));
  const owner = h('button', { class: 'ob-f-in ob-f-pick', type: 'button' });
  const paintOwner = () => owner.replaceChildren(h('span', { class: 'ob-f-pick-v' }, ...(v.owner ? [obFace(v.owner, 'pb-av ob-f-av'), v.owner] : [h('span', { class: 'ob-faint' }, 'Unassigned')])),
    h('span', { class: 'ob-f-pick-c', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>' }));
  owner.onclick = (e) => { e.stopPropagation(); obPeoplePick(owner, v.owner, (n) => { v.owner = n; paintOwner(); }); };
  paintOwner();
  const due = h('input', { class: 'ob-f-in', type: 'date' });
  const msg = h('p', { class: 'ob-f-msg', hidden: true });
  const save1 = () => {
    const miss = [!title.value.trim() && 'the obligation', !sum.value.trim() && 'a summary', !v.type && 'a type', !v.contract && 'the contract'].filter(Boolean);
    if (miss.length) { msg.textContent = `Add ${miss.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`; msg.hidden = false; return; }
    const d = obData();
    const o = { id: `OB-${d.next++}`, title: title.value.trim(), contract: v.contract, clause: v.clause, type: v.type, by: v.by, every: v.every || undefined, due: due.value || null,
      when: due.value ? null : 'No date set', owner: v.owner, risk: v.risk, status: 'open', act: 'manual', why: 'Added by hand',
      summary: sum.value.trim().replace(/([^.])$/, '$1.'), hand: true };
    if (!o.every) delete o.every;
    d.items.unshift(o); obLog(o, USER.name, 'added this by hand'); save();
    close(); MX.flash = o.id; MX.obligations.list.tab = 'open'; t.paint();
    pbToast(`${o.id} added`, { label: 'Undo', run: () => { d.items = d.items.filter(x => x !== o); save(); t.paint(); } });
  };
  dim.append(h('div', { class: 'pb-dlg ob-dlg ob-new', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'New Obligation' },
    h('header', { class: 'ob-new-h' }, h('h2', { class: 'pb-dlg-t' }, 'New Obligation'),
      h('button', { class: 'pb-btn', type: 'button', onclick: close }, 'Cancel'),
      h('button', { class: 'pb-btn pb-btn--primary', type: 'button', onclick: save1 }, 'Add Obligation')),
    h('div', { class: 'ob-new-b' }, msg,
      field('Obligation', title, true), field('Summary', sum, true), field('Type', type, true), field('Contract', ctBox, true), clauseF,
      field('Responsible party', party), field('Due date', due), field('Trigger', every), field('Owner', owner), field('Risk', risk))));
  document.body.append(dim);
  addEventListener('keydown', onKey, true);
  requestAnimationFrame(() => title.focus());
}

/* nothing read yet: what goes here, and the one way to fill it */
function obEmptyPage() {
  const go1 = h('button', { class: 'btn btn--primary', type: 'button', onclick: (e) => { e.stopPropagation(); obPickContract(e.currentTarget, null); } }, 'Read a Signed Contract');
  return mxListPage(OB_NAME, null, h('div', { class: 'ob-empty' },
    h('span', { class: 'ob-empty-ic' }, icon('dolist', 'ico')),
    h('b', {}, 'No obligations yet'),
    h('p', {}, 'Clavia reads your signed contracts and lists what each one commits you and the other side to do, with the clause it comes from.'),
    go1));
}
function obMissing(id) {
  return mxListPage(OB_NAME, null, h('div', { class: 'ob-empty' },
    h('b', {}, `${id} was not found`),
    h('p', {}, 'It may have been removed.'),
    h('button', { class: 'btn', type: 'button', onclick: () => { mxClose('obligations'); go('obligations'); } }, 'Back to Obligations')));
}

/* ── met, waived, reopened ────────────────────────────────────── */
function obSetMet(o, rec, after, quiet) {
  const was = structuredClone(o);
  o.status = 'met';
  o.met = { by: USER.name, at: obToday(), evidence: rec?.evidence || null, note: rec?.note || null };
  obLog(o, USER.name, rec?.log || `changed the status to «Met»`);
  let next = null;
  /* a repeating obligation comes back with its next date */
  if (o.every && o.due && !rec?.noRoll) next = obRoll(o);
  save(); after?.();
  if (!quiet) pbToast(next ? `Met. The next one is due ${obDate(next.due, true)}` : `${o.id} is met`, { label: 'Undo', run: () => obUndo(o, was, next, after) });
  return next;
}
function obRoll(o) {
  const d = obData(), step = { Monthly: 1, Quarterly: 3, Yearly: 12 }[o.every] || 12;
  const n = new Date(o.due + 'T12:00'); n.setMonth(n.getMonth() + step);
  const next = { ...structuredClone(o), id: `OB-${d.next++}`, due: obIso(n), status: 'open', prev: o.id };
  delete next.met; delete next.waived; delete next.sent; delete next.decision; delete next.nextId; delete next.check;
  d.items.push(next);
  obLog(next, null, `set the next date from ${o.id}`);
  o.nextId = next.id;
  return next;
}
function obUndo(o, was, next, after) {
  const d = obData();
  Object.keys(o).forEach(k => delete o[k]); Object.assign(o, was);
  if (next) d.items = d.items.filter(x => x !== next);
  save(); after?.();
}
function obReopen(o, after) {
  const was = structuredClone(o);
  const wasSt = o.status; o.status = 'open'; delete o.met; delete o.waived; delete o.decision; obLog(o, USER.name, `reopened this: the status went from «${MX_ST.obl[wasSt].label}» to «Open»`); save(); after?.();
  pbToast(`${o.id} is open again`, { label: 'Undo', run: () => obUndo(o, was, null, after) });
}
/* waiving needs a reason: it is the record of why nobody did it */
function obWaive(o, after) {
  const dim = h('div', { class: 'pb-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  const why = h('textarea', { class: 'ob-f-in ob-f-ta', rows: '3', placeholder: `For example: ${obContract(o.contract).cp} agreed by email on 3 December that it is not needed this year.` });
  const msg = h('p', { class: 'ob-f-msg', hidden: true }, 'Say why, so the record shows it.');
  const go1 = () => {
    if (!why.value.trim()) { msg.hidden = false; why.focus(); return; }
    const was = structuredClone(o);
    o.status = 'waived'; o.waived = { by: USER.name, at: obToday(), reason: why.value.trim() };
    obLog(o, USER.name, `waived this: “${why.value.trim()}”`); save(); close(); after?.();
    pbToast(`${o.id} is waived`, { label: 'Undo', run: () => obUndo(o, was, null, after) });
  };
  dim.append(h('div', { class: 'pb-dlg ob-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Waive this obligation' },
    h('h2', { class: 'pb-dlg-t' }, 'Waive this obligation'),
    h('p', { class: 'pb-confirm-lead' }, o.title),
    h('div', { class: 'ob-f' }, h('span', { class: 'ob-f-l' }, 'Why'), why), msg,
    h('footer', { class: 'pb-confirm-foot' },
      h('button', { class: 'pb-btn', type: 'button', onclick: close }, 'Cancel'),
      h('button', { class: 'pb-btn pb-btn--primary', type: 'button', onclick: go1 }, 'Waive'))));
  document.body.append(dim);
  addEventListener('keydown', onKey, true);
  requestAnimationFrame(() => why.focus());
}

/* ── evidence: kept on the obligation (1 Dec) ───────────────────── */
const OB_EV_MARKS = {
  A: '<path d="M13 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5H11"/><path d="M13 3.5V8h4.5"/><path d="M17.5 8v3.5"/><path d="M8 11.5h5M8 15h3"/><circle cx="16.5" cy="16.5" r="3.5"/><path d="m15.1 16.6 1 1 1.9-2"/>',   // sealed page
  B: '<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/><path d="m9 14.5 2 2 4-4"/><path d="M9 2.5v5a1.5 1.5 0 0 0 3 0V4"/>',   // clipped proof
  C: '<path d="M13 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5H10"/><path d="M13 3.5V8h4.5V10"/><path d="M8 11.5h4M8 15h2"/><circle cx="15.5" cy="15.5" r="3.2"/><path d="m17.8 17.8 2.7 2.7"/>',   // examined page
  D: '<path d="M8.5 5.5V5A1.5 1.5 0 0 1 10 3.5h6.5L20 7v10.5a1.5 1.5 0 0 1-1.5 1.5H18"/><rect x="4" y="7" width="12.5" height="13.5" rx="1.5"/><path d="m7.3 14 2 2 3.7-3.8"/>',   // proof stack
};
const OB_EV_PICK = 'A';
function obEv(o) { const d = obData(); d.ev ||= {}; return (d.ev[o.id] ||= structuredClone(OB_FOUND[o.id] || [])); }
/* everything that counts, with the file kept when it was marked met (a sent notice, a receipt) when it is not already there */
function obEvAll(o) {
  const list = obEv(o), m = o.met;
  if (!m?.evidence || list.some(e => e.name === m.evidence || e.files?.includes(m.evidence))) return list;
  return [...list, { id: 'met', src: 'file', state: 'kept', derived: true, by: m.by, keptAt: m.at, at: m.at, name: m.evidence, text: m.note ? [m.note] : [] }];
}
const obEvName = (e) => e.title ? e.title : e.src === 'outlook' ? e.subject : e.src === 'slack' ? `Message in #${e.channel}`
  : e.src === 'note' ? 'Note' : (e.files?.length > 1 ? `${e.files[0].replace(/\.\w+$/, '')} and ${e.files.length - 1} more` : (e.name || '').replace(/\.\w+$/, ''));
const obEvLine = (e) => e.src === 'outlook' ? `${e.sent ? 'Sent to ' + e.to : 'Email from ' + e.from + (e.org ? ', ' + e.org : '')} on ${obDate(e.at, true)}: ${e.subject}.`
  : e.src === 'slack' ? `${e.from} in #${e.channel} on ${obDate(e.at, true)}.` : `${obEvName(e)}, added by ${e.by} on ${obDate(e.at, true)}.`;
/* the item itself, beside the page: an email as an email, a Slack message as a message, a note or files as kept */
function obEvDoc(o, e) {
  const paras = (e.text || []).map(t => h('p', { class: 'doc-p' }, ...t.split('\n').flatMap((l, i) => i ? [h('br'), l] : [l])));
  const files = e.files?.length ? h('div', { class: 'ob-ev-files' }, ...e.files.map(f => h('span', { class: 'rqx-file' }, mxTile('file', mxExt(f)), h('span', { class: 'rqx-file-n' }, f)))) : null;
  const when = `${obLong(e.at)}${e.time ? ' at ' + e.time : ''}`;
  if (e.src === 'outlook') return [h('h1', { class: 'doc-h1 ob-ev-h1' }, e.subject),
    h('dl', { class: 'ob-mail' }, h('dt', {}, 'From'), h('dd', {}, e.from, e.org ? h('span', { class: 'ob-faint' }, `, ${e.org}`) : null),
      h('dt', {}, 'To'), h('dd', {}, e.to), h('dt', {}, 'Date'), h('dd', {}, when)),
    files, ...paras];
  if (e.src === 'slack') return [h('h1', { class: 'doc-h1 ob-ev-h1' }, `#${e.channel}`),
    h('div', { class: 'ob-slack' }, e.bot ? h('span', { class: 'ob-slack-bot', html: OB_IC('<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 7V4M9 12h.01M15 12h.01"/>', 18) }) : mxFace(e.from, 'pb-av ob-slack-av'),
      h('div', {}, h('div', { class: 'ob-slack-h' }, h('b', {}, e.from), h('span', { class: 'ob-faint' }, when)), ...paras))];
  return [h('h1', { class: 'doc-h1 ob-ev-h1' }, obEvName(e)), h('p', { class: 'doc-meta rqp-meta-line' }, `Kept on ${o.id} · added by ${e.by} on ${obLong(e.at)}`), files, ...paras];
}

/* ── the page: the obligation on the left, its contract on the right ── */
const OB_IC = (p, w = 16) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const OB_FILE_IC = OB_IC('<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/><path d="M8.5 13h7M8.5 16.5h4.5"/>', 15);
const obNoText = (no) => /^Sch/.test(no) ? no.replace(/^Sch\.?\s*/, 'Schedule ') : no;

function obPage(o) {
  /* a toast left from another obligation would undo the wrong thing here */
  if (typeof pbToastEl !== 'undefined' && pbToastEl) { pbToastEl.remove(); pbToastEl = null; }
  const ct = obContract(o.contract);
  const ob = MX.obligations;
  let tab = ['overview', 'evidence', 'details', 'activity'].includes(ob.tab) ? ob.tab : 'overview';
  /* what the right pane shows: the contract, the draft the next step prepared, or a file kept as evidence */
  let pane = 'contract', draft = null, evidence = null, choice = null;
  if (ob.resolve && obV() === 2 && obOpenish(o)) { const p = obPlan(o); if (p.draftNow) { draft = p.draftNow(); pane = 'draft'; choice = 'review'; } }
  ob.resolve = false;
  const repaint = () => { const y = leftIn.scrollTop; paintLeft(); leftIn.scrollTop = y; paintRight(); };

  /* ── left ── */
  const leftIn = h('div', { class: 'rqp-left-in ob-left-in' });
  const more = h('button', { class: 'br-dots', type: 'button', 'aria-label': 'More actions', 'data-tip': 'More Actions', html: PB_SVG.dots,
    onclick: (e) => { e.stopPropagation(); mxGlyphs(); menu(more, [
      obOpenish(o) ? { label: 'Mark as Met', icon: 'use', run: () => obSetMet(o, null, repaint) } : { label: 'Reopen', icon: 'retry', run: () => obReopen(o, repaint) },
      obOpenish(o) ? { label: 'Waive…', icon: 'pause', run: () => obWaive(o, repaint) } : null,
      { label: 'Copy Link', icon: 'link', run: () => { navigator.clipboard?.writeText(location.href.split('#')[0] + '#obligations/' + o.id); pbToast('Link copied'); } },
      { rule: true },
      { label: 'Remove', icon: 'trash', danger: true, run: () => pbConfirm({ title: `Remove ${o.id}?`, lead: `“${o.title}” leaves the list. The contract is not changed.`, action: 'Remove',
        run: () => { const d = obData(), i = d.items.indexOf(o); d.items.splice(i, 1); save(); mxClose('obligations'); go('obligations');
          pbToast(`${o.id} removed`, { label: 'Undo', run: () => { d.items.splice(i, 0, o); save(); obOpen(o.id); } }); } }) },
    ].filter(Boolean)); } });

  /* the tabs, as in Intake (1 Dec): Overview, Evidence, Details, Activity */
  const tabsDef = [['overview', 'Overview'], ['evidence', 'Evidence'], ['details', 'Details'], ['activity', 'Activity']];
  const ink = h('span', { class: 'br-ink', 'aria-hidden': 'true' });
  const evN = h('span', { class: 'rqp-tab-n' });
  const setTab = (k) => { tab = k; ob.tab = k; tabBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k))); placeInk(); paintBody(); leftIn.scrollTop = 0; };
  const tabBtns = tabsDef.map(([k, label]) => h('button', { class: 'br-tab', type: 'button', role: 'tab', 'data-k': k, 'aria-selected': String(k === tab),
    onclick: () => setTab(k) }, label, k === 'evidence' ? evN : null))
  const tabs = h('div', { class: 'br-tabs', role: 'tablist' }, ...tabBtns, ink);
  const placeInk = () => { const on = tabBtns.find(b => b.dataset.k === tab); if (on?.offsetWidth) { ink.style.setProperty('--w', on.offsetWidth + 'px'); ink.style.setProperty('--x', on.offsetLeft + 'px'); } };
  const body = h('div', { class: 'ob-body' });

  /* due and risk are changed where you read them, like owner and status (review round 1) */
  const editLog = (what, undo) => { save(); repaint(); pbToast(what, { label: 'Undo', run: () => { undo(); save(); repaint(); } }); };
  const dueBtn = () => {
    const d = obDueText(o), plain = o.due && (!d.cls || d.cls === 'is-done');
    const wrap = h('span', { class: 'ob-edit-wrap' });
    const show = () => wrap.replaceChildren(h('button', { class: 'ob-edit', type: 'button', 'data-tip': 'Change Due Date', onclick: edit },
      plain ? h('span', { class: 'ob-due' + (d.cls ? ' ' + d.cls : '') }, obLong(o.due)) : obDue(o),
      !plain && o.due ? h('span', { class: 'ob-prop-sub' }, obLong(o.due)) : !o.due ? h('span', { class: 'ob-prop-sub' }, o.when) : null));
    /* a click turns the date into a field in place: pick, and it saves; Escape or leaving puts it back */
    function edit() {
      const inp = h('input', { type: 'date', class: 'ob-f-in ob-date-edit', value: o.due || obToday(), 'aria-label': 'Due date',
        onchange: () => { if (!inp.value || inp.value === o.due) return show(); const was = o.due, wasW = o.when; o.due = inp.value; o.when = null;
          obLog(o, USER.name, was ? `changed the due date from «${obLong(was)}» to «${obLong(o.due)}»` : `set the due date to «${obLong(o.due)}»`); editLog(`Due date set to ${obDate(o.due, true)}`, () => { o.due = was; o.when = wasW; }); },
        onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); show(); } },
        onblur: () => setTimeout(() => { if (wrap.contains(inp)) show(); }, 150) });
      wrap.replaceChildren(inp); inp.focus();
      try { inp.showPicker(); } catch {}
    }
    show();
    return wrap;
  };
  const riskBtn = (sub = true) => {
    const b = h('button', { class: 'ob-edit', type: 'button', 'data-tip': 'Change Risk', 'aria-haspopup': 'menu',
      /* the list's risk menu (1 Dec): each level with its bars, the current one ticked */
      onclick: (e) => { e.stopPropagation(); pbWaysMenu(b, 'ob-risk-' + o.id, Object.entries(OB_RISK).map(([k, r]) => ({ key: k, name: r.label, on: k === o.risk,
        icon: () => h('span', { class: 'ob-risk ob-risk--mark', 'data-k': k, html: OB_BARS(r.n) }) })), (k) => {
        if (k === o.risk) return; const was = o.risk; o.risk = k; obLog(o, USER.name, `changed the risk from «${OB_RISK[was].label}» to «${OB_RISK[k].label}»`);
        editLog(`Risk set to ${OB_RISK[k].label}`, () => { o.risk = was; }); }, { keyboard: e.detail === 0, small: true }); } }, obRisk(o, false));
    return h('span', { class: 'ob-prop-risk' }, b, sub && obOpenish(o) ? h('span', { class: 'ob-prop-sub' }, o.why) : null);
  };
  /* Details: every field, label beside value, in Intake's rows; the ones you own change where you read them */
  const row = (label, value, wide) => value == null || value === '' ? null : h('div', { class: 'rqd-c' + (wide ? ' is-wide' : '') }, h('span', { class: 'rqd-l' }, label), h('span', { class: 'rqd-v' }, value));
  const sec = (title, ...rows) => h('section', { class: 'rqv' }, h('h3', { class: 'rqv-h' }, title), h('div', { class: 'rqv-rows' }, ...rows.filter(Boolean)));
  const details = () => [
    sec('Obligation',
      row('Status', obStatusBtn(o, repaint)),
      row('Due date', dueBtn()),
      row('Owner', obOwnerBtn(o, repaint)),
      row('Risk', riskBtn(false)),
      row('If missed', o.why),
      row('Responsible party', obParty(o, true)),
      row('Type', obTypeBtn(o, repaint)),
      row('Trigger', obEvery(o)),
      row('Amount', o.amount || null)),
    sec('Contract',
      row('Contract', h('button', { class: 'ob-link', type: 'button', onclick: () => showContract({ contract: o.contract, clause: o.clause }) }, ct.name)),
      row('Counterparty', obCp(ct.party, true)),
      row('Signed', obSignedLong(ct)),
      row('Value', ct.value || null),
      row('Notices to', ct.notice ? `${ct.notice.to}, ${ct.notice.address}` : null),
      row('Sent', ct.notice ? ct.notice.method.replace(/^by /, 'By ') : null)),
    null,   /* "Also in this contract" removed from Details (1 Dec) */
  ].filter(Boolean);

  /* Contracts (1 Dec, round 2): each signed document as a card, the list's hover card made whole — the document's mark,
     name and date on top, then every clause this obligation is read from, its binding sentence marked. A card folds
     to its top line; a clause opens the contract at it. When two documents apply, the governing one first, marked. */
  ob.fold ||= {};
  /* the citations in reading order: grouped by document, the governing one first; number n is cites[n - 1] */
  const cites = (() => { const gs = []; for (const x of obSources(o)) { let g = gs.find(y => y.contract === x.contract); if (!g) gs.push(g = { contract: x.contract, clauses: [] }); g.clauses.push(x.clause); }
    return gs.flatMap(g => g.clauses.map(clause => ({ contract: g.contract, clause }))).filter(c => obContract(c.contract)?.clauses.some(x => x.no === c.clause)); })();
  /* a citation mark in a sentence (1 Dec): the number, as in Contract below; a click opens the contract at it and marks it below */
  const citeMark = (n) => {
    const c = cites[n - 1];
    const go1 = () => { showContract({ contract: c.contract, clause: c.clause });
      requestAnimationFrame(() => { const el = body.querySelectorAll('.ob-ctc-cl')[n - 1]; if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); }); };
    const b = h('button', { class: 'ob-cite', type: 'button', 'aria-label': `Citation ${n}`, onclick: (e) => { e.stopPropagation(); obHcHide(); go1(); } }, String(n));
    /* on hover, the citation itself (1 Dec): the file, the clause, and its text with the binding sentence marked;
       the arrow opens it in the contract beside the page */
    return obHover(b, () => { const dc = obContract(c.contract), cl = dc.clauses.find(x => x.no === c.clause);
      return [h('div', { class: 'ob-cc-h' },
          h('span', { class: 'ob-cc-ic' }, h('img', { src: obFileArt(dc.file), alt: '' })),
          h('span', { class: 'ob-cc-t' }, h('span', { class: 'ob-cc-n' }, dc.file), h('span', { class: 'ob-cc-s' }, `Signed ${dc.signed}`)),
          h('button', { class: 'rqp-fold ob-cc-open', type: 'button', 'aria-label': 'Open in the contract', 'data-tip': 'Open in the Contract',
            html: OB_IC('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>', 16),
            onclick: (e) => { e.stopPropagation(); obHcHide(); go1(); } })),
        h('p', { class: 'ob-cc-b' }, h('span', { class: 'ob-cc-no' }, obNoText(cl.no)), ' ', h('b', {}, `${cl.head}.`), ' ', ...obHilite(cl.text, n === 1 ? o : null))]; });
  };
  const citeMarks = (ns) => ns.filter(n => cites[n - 1]).length ? h('span', { class: 'ob-cites' }, ...ns.filter(n => cites[n - 1]).map(citeMark)) : null;
  /* which citations back each line: the seed can say (o.cites); else the obligation itself is the first, and what a miss costs
     is the citation that says so */
  const citesFor = (k) => o.cites?.[k] || (k === 'missed' ? cites.map((c, i) => /withhold|interest|suspend|renews? automatically|lost|credit|terminat|accepted/i.test(obContract(c.contract).clauses.find(x => x.no === c.clause).text) ? i + 1 : 0).filter(Boolean)
    : k === 'sources' ? cites.map((c, i) => i + 1) : [1]);
  const source = () => {
    if (!obClause(o)) return h('section', { class: 'rqv' }, h('h3', { class: 'rqv-h' }, 'Contract'), h('p', { class: 'ob-sec-p ob-faint' }, 'Added by hand, so there is no clause.'));
    const groups = [];
    for (const x of obSources(o)) { let g = groups.find(y => y.contract === x.contract); if (!g) groups.push(g = { contract: x.contract, clauses: [] }); g.clauses.push(x.clause); }
    const CHEV = OB_IC('<path d="m7 10 5 5 5-5"/>', 14);
    let n = 0;   /* citations are numbered 1, 2, 3 across the documents, in reading order */
    const card = (g, gi) => { const dc = obContract(g.contract), key = o.id + ':' + g.contract;
      /* closed by default (1 Dec): the citations open from "N citations" at the right of the document row */
      if (ob.fold[key] === undefined) ob.fold[key] = true;
      const box = h('div', { class: 'ob-ctc' + (ob.fold[key] ? ' is-folded' : '') });
      /* the document as Intake's Recent Documents row (1 Dec): file tile, name, signed date under it, ⋯ at the right edge.
         The ⋯ holds open, show or hide the citations, download, copy link; the row itself opens the contract */
      const toggle = () => { ob.fold[key] = !ob.fold[key]; box.classList.toggle('is-folded', ob.fold[key]); };
      const dots = h('button', { class: 'br-dots ob-ctc-dots', type: 'button', 'aria-label': 'More actions', 'data-tip': 'More Actions', html: PB_SVG.dots,
        onclick: (e) => { e.stopPropagation(); mxGlyphs(); menu(dots, [
          { label: 'Open Contract', icon: 'open', run: () => showContract({ contract: g.contract, clause: g.clauses[0] }) },
          { label: 'Download', icon: 'download', run: () => pbToast(`Downloading ${dc.file}`) },
          { label: 'Copy Link', icon: 'copy', run: () => { navigator.clipboard?.writeText(location.href.split('#')[0] + '#obligations/' + o.id); pbToast('Link copied'); } },
        ]); } });
      const fold = h('button', { class: 'ob-ctc-toggle', type: 'button', 'aria-expanded': String(!ob.fold[key]),
        onclick: (e) => { e.stopPropagation(); toggle(); fold.setAttribute('aria-expanded', String(!ob.fold[key])); } },
        h('span', { class: 'ob-ctc-cnt' }, g.clauses.length === 1 ? '1 citation' : `${g.clauses.length} citations`));   /* no chevron (1 Dec) */
      box.append(
        h('div', { class: 'rqp-dc ob-ctc-h', role: 'button', tabindex: '0', onclick: () => showContract({ contract: g.contract, clause: g.clauses[0] }),
          onkeydown: (e) => { if (e.key === 'Enter') showContract({ contract: g.contract, clause: g.clauses[0] }); } },
          /* the file's own mark (1 Dec: "use the PDF logo"), as in the list's Contract column */
          h('img', { class: 'ob-ctc-ic', src: obFileArt(dc.file), alt: '' }),
          /* "2 citations · Signed 12 Feb 2025" (1 Dec); the box's notch points at the count */
          h('span', { class: 'rqp-person-t' }, h('span', { class: 'rqp-pc-n' }, dc.name),
            h('span', { class: 'rqp-pc-r' }, `Signed ${dc.signed}`)),
          /* no Governs tag (1 Dec: Reasoning says which applies); "N citations" then the ⋯ */
          fold, dots),
        /* the citations in a subtle box set in under the document's name, joined to the file mark by an elbow line (1 Dec) */
        h('div', { class: 'ob-ctc-b' }, h('div', {}, h('div', { class: 'ob-ctc-box' }, ...g.clauses.map((no, ci) => { const cl = dc.clauses.find(x => x.no === no); if (!cl) return null;
          return h('button', { class: 'ob-ctc-cl', type: 'button', onclick: () => showContract({ contract: g.contract, clause: no }) },
            /* the text only (1 Dec: "remove 4.6 … just keep the actual text"); the clause is named on the mark's tooltip */
            h('span', { class: 'ob-ctc-num', 'aria-label': `Citation ${++n}, ${obRef(cl.no)}`, 'data-tip': `${obRef(cl.no).replace(/^c/, 'C')} · ${cl.head}` }, String(n)),
            h('span', { class: 'ob-ev-t' }, ...obHilite(cl.text, gi === 0 && ci === 0 ? o : null))); })))));
      /* the notch sits under the middle of "N citations", measured once the card is on the page */
      requestAnimationFrame(() => { const c = box.querySelector('.ob-ctc-toggle'), b = box.querySelector('.ob-ctc-box'); if (!c || !b) return;
        const cr = c.getBoundingClientRect(), br = b.getBoundingClientRect(); if (cr.width) b.style.setProperty('--notch-x', (cr.left - br.left + cr.width / 2) + 'px'); });
      return box; };
    /* on hover (1 Dec): link another signed contract's clause to this obligation, or open the contract in full */
    const linkBtn = h('button', { class: 'rqv-all', type: 'button' }, h('span', { html: OB_IC('<path d="M12 5v14M5 12h14"/>', 12) }), 'Link Contract');
    linkBtn.onclick = (e) => { e.stopPropagation();
      menu(linkBtn, OB_CONTRACTS.filter(c => !OB_ONE_CONTRACT || c.id === o.contract).map(c => ({ label: c.name, run: () => setTimeout(() => menu(linkBtn, [...c.clauses].sort((a, b) => obNoCmp(a.no, b.no))
        .filter(x => !obSources(o).some(y => y.contract === c.id && y.clause === x.no))
        .map(x => ({ label: `${obNoText(x.no)} · ${x.head}`, run: () => {
          const was = structuredClone(o); (o.also ||= []).push({ contract: c.id, clause: x.no });
          obLog(o, USER.name, `linked «${c.short} ${obNoText(x.no)}» from ${c.cp}`); save(); repaint();
          pbToast(`Linked ${c.short} ${obNoText(x.no)}`, { label: 'Undo', run: () => { obUndo(o, was, null, repaint); const l = obData().log[o.id]; l?.pop(); save(); } }); } }))), 0) }))); };
    return h('section', { class: 'rqv ob-hov' },
      h('div', { class: 'rqv-hrow' }, h('h3', { class: 'rqv-h' }, groups.length > 1 ? 'Contracts' : 'Contract'),
        h('span', { class: 'ob-hacts' }, OB_FX_LINK ? linkBtn : null, h('button', { class: 'rqv-all', type: 'button', onclick: () => showContract({ contract: o.contract, clause: o.clause }) }, 'View All',
          h('span', { html: OB_IC('<path d="M9 6l6 6-6 6"/>', 12) })))),
      h('div', { class: 'ob-ctcs' }, ...groups.map(card)),
      null);   /* which applies is said once, in Reasoning (1 Dec) */
  };

  /* the other obligations in the same contract */
  const siblings = () => { const sib = obAll().filter(x => x.contract === o.contract && x !== o);
    if (!sib.length) return null;
    return h('section', { class: 'rqv' },
      h('h3', { class: 'rqv-h' }, 'Also in this contract'),
      h('div', { class: 'ob-sibs' }, ...sib.map(x => h('button', { class: 'ob-sib', type: 'button', onclick: () => obOpen(x.id) },
        h('span', { class: 'ob-sib-t' }, x.title), obDue(x), obRisk(x, false))))); };

  /* Activity in Intake's own shape (27 Nov: "not looking like activity in intake"): Intake's comment box on top,
     then newest first, grouped by day; one row per thing done (face, who, what, time); what someone wrote sits in a bubble */
  const signed = (() => { const d = new Date(ct.signed + ' 12:00'); return isNaN(d) ? '2026-01-01' : obIso(d); })();
  const dayOf = (iso) => { const n = obDays(iso); return n === 0 ? 'Today' : n === -1 ? 'Yesterday'
    : (() => { const d = new Date(iso + 'T12:00'), f = (o) => d.toLocaleDateString('en-GB', o);
        return `${f({ weekday: 'long' })} ${d.getDate()} ${f({ month: 'long' })}${iso.startsWith('2026') ? '' : ' ' + d.getFullYear()}`; })(); };
  /* seeded history has dates only: give each a steady working-hours time */
  const timeOf = (at, ts, what) => { if (ts > 1) return new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    let x = 0; for (const c of at + what) x = (x * 31 + c.charCodeAt(0)) >>> 0; return `${String(8 + x % 10).padStart(2, '0')}:${String((x >> 4) % 60).padStart(2, '0')}`; };
  const actRows = () => {
    const hist = [...(OB_HISTORY[o.id] || []).map(([at, who, what]) => [at, who, what, 0]), ...(obData().log[o.id] || [])];
    if (o.waived && !hist.some(r => /^waived/.test(r[2]))) hist.push([o.waived.at, o.waived.by, `waived this: “${o.waived.reason}”`, 1]);
    if (o.met && !hist.some(r => /met|sent|paid|received|decided|served/.test(r[2]))) hist.push([o.met.at, o.met.by, o.met.note ? `marked this as met: ${o.met.note}` : 'marked this as met', 1]);
    const found = o.prev || hist.some(r => /found this|added this by hand/.test(r[2])) ? null : [signed, null, o.hand ? 'added this by hand' : `found this in the executed agreement, ${obRef(o.clause || '')}`, -1];
    /* what Clavia found in Outlook and Slack, and the evidence added before today, from the seed (1 Dec) */
    for (const e of OB_FOUND[o.id] || []) {
      /* Clavia's finds: what came in, not what we sent or uploaded */
      if ((e.src === 'outlook' && !e.sent) || e.src === 'slack') hist.push([e.at, null, e.src === 'slack' ? `found a message from ${e.from} in #${e.channel} on Slack` : `found an email from ${e.from} in Outlook`, 0.5]);
      const name = e.title || e.subject || e.name || 'a file';
      if (e.state === 'kept' && e.by && !hist.some(r => r[2].includes(`«${name}» as evidence`))) hist.push([e.keptAt || e.at, e.by, `added «${name}» as evidence`, 0.6]);
    }
    return [...hist, ...(found ? [found] : [])].sort((a, b) => b[0].localeCompare(a[0]) || (b[3] || 0) - (a[3] || 0));
  };
  const entry = ([at, who, what, ts, kind, files], cont, last) => {
    const note = kind === 'note' || /^noted: “/.test(what);
    const text = kind === 'note' ? what : note ? what.replace(/^noted: “|”$/g, '') : null;
    const name = !who ? 'Clavia' : who === USER.name ? 'You' : who;
    const face = !who ? h('span', { class: 'rqx-av rqx-av--clavia' }, quillEl('static', { cls: 'rqx-q' })) : mxFace(who, 'rqx-av');
    return h('div', { class: 'rqx' + (cont ? ' is-cont' : '') + (last ? ' is-last' : '') + (note ? ' is-said is-note' : ' is-event') },
      h('span', { class: 'rqx-face' }, cont ? h('span', { class: 'rqx-pip' }) : face),
      h('div', { class: 'rqx-b' },
        h('div', { class: 'rqx-h' }, h('span', { class: 'rqx-who' }, name), ' ', h('span', { class: 'rqx-what' }, ...(note ? [text ? 'commented' : 'shared files']
          /* «values» in a log line are what changed: set in ink so "from Medium to Low" reads at a glance */
          : what.split(/(«[^»]*»)/).filter(Boolean).map(x => /^«.*»$/.test(x) ? h('span', { class: 'rqx-val' }, x.slice(1, -1)) : x))),
          h('span', { class: 'rqx-time' }, timeOf(at, ts, what))),
        note && text ? h('div', { class: 'rqx-t is-note' }, ...(typeof mxAtNames === 'function' ? mxAtNames(text) : [text])) : null,
        files?.length ? h('div', { class: 'rqx-files' }, ...files.map(f => h('span', { class: 'rqx-file' }, mxTile('file', mxExt(f)),
          h('span', { class: 'rqx-file-n' }, f.replace(/\.(docx?|pdf|txt|md|xlsx|msg)$/i, ''))))) : null));
  };
  const log = h('div', { class: 'rqa ob-rqa' });
  const paintLog = () => {
    const rows = actRows(), out = []; let day = null, prev = null;
    rows.forEach((r, n) => {
      const d = dayOf(r[0]);
      if (d !== day) { day = d; prev = null; out.push(h('div', { class: 'rqa-day' }, d)); }
      const quiet = (x) => x[4] !== 'note' && !/^noted/.test(x[2]);
      const cont = prev && prev[1] === r[1] && quiet(prev) && quiet(r);
      const last = !rows[n + 1] || dayOf(rows[n + 1][0]) !== d;
      out.push(entry(r, cont, last)); prev = r;
    });
    log.replaceChildren(...out);
  };
  /* Intake's comment box: type, @ someone, send; it lands at the top of the log */
  const box = h('textarea', { class: 'mx-reply-in', rows: '1', placeholder: 'Add a comment', 'aria-label': 'Add a comment' });
  const sendB = h('button', { class: 'mx-rq-send', type: 'button', disabled: true, 'aria-label': 'Send', 'data-tip': 'Send',
    html: OB_IC('<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>', 13) });
  const atB = h('button', { class: 'rqx-c-b', type: 'button', 'aria-label': 'Mention someone', 'data-tip': 'Mention Someone',
    html: OB_IC('<circle cx="12" cy="12" r="3.6"/><path d="M15.6 12v1.4a2.6 2.6 0 0 0 5.2 0V12a8.8 8.8 0 1 0-3.4 6.9"/>', 15) });
  const tag = (anchor, typed) => menu(anchor, OB_PEOPLE.filter(p => p.name !== USER.name).map(p => ({ label: p.name, run: () => {
    const at = box.selectionStart, before = box.value.slice(0, at).replace(typed ? /@$/ : /$/, ''), after = box.value.slice(at);
    box.value = `${before}@${p.name} ${after}`; const c = before.length + p.name.length + 2; box.focus(); box.setSelectionRange(c, c); sendB.disabled = false; } })));
  atB.onclick = (e) => { e.stopPropagation(); tag(atB, false); };
  let att = [];
  const chips = h('div', { class: 'rqx-c-files', hidden: true });
  const paintAtt = () => { chips.replaceChildren(...att.map((f, i) => h('span', { class: 'rqx-file' }, mxTile('file', mxExt(f)),
    h('span', { class: 'rqx-file-n' }, f.replace(/\.(docx?|pdf|txt|md|xlsx|msg)$/i, '')),
    h('button', { class: 'rqx-file-x', type: 'button', 'aria-label': `Remove ${f}`, html: OB_IC('<path d="M7 7l10 10M17 7 7 17"/>', 10), onclick: () => { att.splice(i, 1); paintAtt(); } }))));
    chips.hidden = !att.length; sendB.disabled = !box.value.trim() && !att.length; };
  const fileIn = h('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => { for (const f of e.target.files) att.push(f.name); e.target.value = ''; paintAtt(); box.focus(); } });
  const attB = h('button', { class: 'rqx-c-b', type: 'button', 'aria-label': 'Attach', 'data-tip': 'Attach', html: OB_IC('<path d="M12 5v14M5 12h14"/>', 15), onclick: () => fileIn.click() });
  const post = () => { const t = box.value.trim(); if (!t && !att.length) return;
    (obData().log[o.id] ||= []).push([obToday(), USER.name, t ? t[0].toUpperCase() + t.slice(1) : '', Date.now(), 'note', att.length ? [...att] : undefined]); save();
    box.value = ''; att = []; paintAtt(); sendB.disabled = true; paintLog(); };
  box.oninput = (e) => { sendB.disabled = !box.value.trim() && !att.length; if (e.data === '@') tag(box, true); };
  box.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); post(); } };
  sendB.onclick = post;
  const composer = h('div', { class: 'mx-rq-composer rqx-compose rqx-compose--rich ob-compose' }, chips, h('div', { class: 'rqx-c-row' }, attB, box, atB, sendB), fileIn);
  const activity = () => { paintLog(); return h('div', { class: 'ob-activity' }, composer, log); };

  /* found by Clavia, not yet checked: the clause is beside it, so the check is one look and one click */
  /* 7 Dec, imports at scale: where this one sits among those to check; Looks Right moves on to the next, ↑ ↓ move between them */
  const toCheck = () => obAll().filter(x => x.check);
  const moveTo = (x) => { if (x) obOpen(x.id); };
  const checkBar = () => { if (!o.check) return null;
    const left = toCheck(), at = left.indexOf(o);
    return h('section', { class: 'ob-verify' },
    h('span', { class: 'ob-verify-q' }, quillEl('static', { cls: 'ob-next-qi' })),
    h('span', { class: 'ob-verify-t' }, `Read from ${obRef(o.clause)}. Check the date, owner and risk against the clause; each can be changed here.`),
    left.length > 1 ? h('span', { class: 'ob-verify-n', 'data-tip': 'Use ↑ and ↓ to move between them' }, `${at + 1} of ${left.length} to check`) : null,
    h('button', { class: 'btn ob-verify-b', type: 'button', onclick: () => {
      const next = left[at + 1] || left[at - 1] || null;
      o.check = false; obLog(o, USER.name, `checked this against ${obRef(o.clause)}`); save();
      if (next && typeof OBI_LIST !== 'undefined' && OBI_LIST) moveTo(next); else repaint();
      pbToast(next ? `Checked. ${mxPlural(left.length - 1, 'obligation')} left to check` : 'Checked', { label: 'Undo', run: () => { o.check = true; save(); obOpen(o.id); } }); } }, 'Looks Right')); };
  if (o.check && typeof OBI_LIST !== 'undefined' && OBI_LIST) {
    const onK = (e) => {
      if (state.view !== 'obligations' || MX.obligations.open !== o.id) return removeEventListener('keydown', onK);
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"]') || document.querySelector('.pb-dim, .menu')) return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const left = toCheck(), at = left.indexOf(o);
      const x = left[at + (e.key === 'ArrowDown' ? 1 : -1)];
      if (x) { e.preventDefault(); removeEventListener('keydown', onK); moveTo(x); }
    };
    addEventListener('keydown', onK);
  }

  const ctx = { repaint, openDraft: (d) => { draft = d; pane = 'draft'; paintRight(); openPane(); }, closeDraft: () => { draft = null; pane = 'contract'; paintRight(); closePane(); },
    /* evidence opens in a pop-up, never in the contract pane (1 Dec) */
    openEvidence: (e) => { const it = typeof e === 'string' ? (obEvAll(o).find(x => x.name === e || x.files?.includes(e)) || { src: 'file', state: 'kept', derived: true, name: e, by: o.met?.by || USER.name, at: o.met?.at || obToday(), text: [] }) : e; evForm(it); },
    setChoice: (c) => { choice = c; }, getChoice: () => choice, draftEl: () => pane === 'draft' ? page : null };
  /* ── evidence: what shows it was done. Clavia reads Outlook and Slack and checks each find against the clause;
     anyone can keep a find, attach a file, add a note, and change the status, all in one place (1 Dec) ── */
  const ev = obEv(o);
  const evKept = () => obEvAll(o).filter(e => e.state === 'kept');
  const evFound = () => ev.filter(e => e.state === 'found');
  const evRejected = () => ev.filter(e => e.state === 'dismissed');
  const evUndo = (msg, was, wasEv, next) => { const n = (obData().log[o.id] || []).length;
    pbToast(msg, { label: 'Undo', run: () => { obUndo(o, was, next, null); ev.splice(0, ev.length, ...wasEv); const l = obData().log[o.id]; if (l) l.length = Math.min(l.length, n - 1); save(); repaint(); } }); };
  const keep = (e, met) => {
    const was = structuredClone(o), wasEv = structuredClone(ev);
    e.state = 'kept'; e.by = USER.name; e.keptAt = obToday();
    obLog(o, USER.name, `added «${obEvName(e)}» as evidence`);
    const next = met ? obSetMet(o, { evidence: e.files?.[0] || null, note: obEvLine(e), log: 'marked this as met', noRoll: false }, null, true) : null;
    save(); repaint(); evUndo(met ? (next ? `Met. The next one is due ${obDate(next.due, true)}` : `${o.id} is met`) : 'Kept as evidence', was, wasEv, next);
  };
  const dismiss = (e) => { const was = structuredClone(o), wasEv = structuredClone(ev);
    e.state = 'dismissed'; obLog(o, USER.name, `marked «${obEvName(e)}» as not evidence`); save(); repaint(); evUndo('Set aside', was, wasEv, null); };
  const unkeep = (e) => { const was = structuredClone(o), wasEv = structuredClone(ev);
    if (e.derived) return; e.state = e.src === 'outlook' || e.src === 'slack' ? 'found' : 'dismissed';
    obLog(o, USER.name, `removed «${obEvName(e)}» from the evidence`); save(); repaint(); evUndo('Removed from the evidence', was, wasEv, null); };
  /* evidence's mark (1 Dec, after the Templates menu): the list's own ruled paper tile, with a small round badge at its
     corner that says how it came in — an envelope for an email, a speech bubble for a message, an arrow for an upload,
     the quill for a note written here. The same construct as "New Template", drawn for evidence */
  const EV_BADGE = {
    outlook: '<rect x="2.5" y="4" width="11" height="8" rx="1.3"/><path d="m3 4.9 5 3.5 5-3.5"/>',
    slack: '<path d="M13 9.6a1.3 1.3 0 0 1-1.3 1.3H6.2L3 13.6V4.3A1.3 1.3 0 0 1 4.3 3h7.4A1.3 1.3 0 0 1 13 4.3z"/>',
    file: '<path d="M8 12.5V4M4.5 7.5 8 4l3.5 3.5"/>',
  };
  /* one mark for all evidence (1 Dec: no corner badge): a single drawing — the list's paper tile, folded corner and all,
     with the tick on the page itself */
  /* the evidence's status, in the same icon family as the obligations table's status (1 Dec):
     a dashed ring waiting for review, the filled tick accepted, the crossed ring rejected */
  const EV_ST = {
    review:   ['To review', '#B7791F', '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.4 2.1" stroke-linecap="round"/></svg>'],
    accepted: ['Accepted', '#2E7D4F', MX_DONE],
    rejected: ['Rejected', '#9A968E', MX_CANCEL],
  };
  const evStOf = (e) => e.state === 'kept' ? 'accepted' : e.state === 'dismissed' ? 'rejected' : 'review';
  /* evidence's mark, round 6 (1 Dec): a round mark that is also its status — a green tick when accepted, an amber
     dashed ring while it waits for review, a grey cross when rejected */
  const EV_ROUND = {
    accepted: '<path d="m4 8.3 2.6 2.6L12 5.5"/>',
    review: '<circle cx="8" cy="8" r="3.4" stroke-dasharray="1.9 1.7"/>',
    rejected: '<path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2"/>',
  };
  /* the row's mark is the status menu's own icon, drawn at 24px (1 Dec): the dashed ring for review, the filled tick for
     accepted, the crossed ring for rejected — the same marks in the list, the menu and the form */
  const evMark = (e) => { const k = e ? evStOf(e) : 'accepted';
    return h('span', { class: 'ob-evk ob-evk-round is-' + k, 'aria-hidden': 'true', html: EV_ST[k][2].replace('<svg ', '<svg width="24" height="24" ').replace(/stroke-width="1\.5"/g, 'stroke-width="1.05"') }); };   /* at 24px the menu's 1.5 reads heavy: 1.05 gives ~1.6px (1 Dec) */
  const evSub = (e) => [e.src === 'outlook' ? `${e.sent ? 'To ' + e.to : e.from + (e.org ? ', ' + e.org : '')}` : e.src === 'slack' ? `${e.from} in #${e.channel}`
    : `${e.by === USER.name ? 'You' : e.by}`, obDate(e.at, true)].join(' · ');
  /* a row, as Intake's document rows: mark, name, who and when; a click opens it beside the page */
  /* on the Overview a row takes you to it in the Evidence tab; there, it opens in a pop-up */
  const goEv = (e) => { setTab('evidence'); requestAnimationFrame(() => { const el = body.querySelector(`[data-ev="${e.id}"]`); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); }); };
  const evRow = (e, opts = {}) => h('div', { class: 'rqp-dc ob-ev-row', role: 'button', tabindex: '0', 'data-ev': opts.go ? null : e.id,
      onclick: () => opts.go ? goEv(e) : ctx.openEvidence(e), onkeydown: (k) => { if (k.key === 'Enter') opts.go ? goEv(e) : ctx.openEvidence(e); } },
    evMark(e),
    h('span', { class: 'rqp-person-t' }, h('span', { class: 'rqp-pc-n' }, obEvName(e)), h('span', { class: 'rqp-pc-r' }, evSub(e))),
    e.state === 'found' ? h('span', { class: 'ob-ev-tag' }, 'To review') : null,
    opts.menu && !e.derived ? (() => { const b = h('button', { class: 'br-dots ob-ev-dots', type: 'button', 'aria-label': 'More actions', 'data-tip': 'More Actions', html: PB_SVG.dots,
      onclick: (k) => { k.stopPropagation(); mxGlyphs(); menu(b, [{ label: 'Open', icon: 'open', run: () => ctx.openEvidence(e) }, { rule: true }, { label: 'Remove from Evidence', icon: 'trash', danger: true, run: () => unkeep(e) }]); } }); return b; })() : null);
  const OK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.3 2.8 2.8 6.2-6.6"/></svg>';
  const NO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="5.2"/></svg>';
  const checks = (e) => e.checks?.length ? h('ul', { class: 'ob-checks ob-ev-checks' }, ...e.checks.map(([ok, t, no]) => h('li', { class: ok ? '' : 'is-no' },
    h('span', { class: 'ob-check-ic', html: ok ? OK : NO }), h('span', { class: 'ob-check-t' }, t), h('span', { class: 'ob-check-w' }, no ? obRef(no) : '')))) : null;
  /* a find to review: what it is, what it shows against the clause, and the call to make */
  const foundCard = (e) => { const all = e.checks?.length && e.checks.every(c => c[0]);
    return h('section', { class: 'ob-found', 'data-ev': e.id },
      evRow(e),
      e.text?.length ? h('p', { class: 'ob-found-t' }, e.src === 'outlook' ? e.text.find(t => t.length > 60) || e.text[0] : e.text[0]) : null,
      checks(e),
      h('div', { class: 'ob-next-go' },
        all && obOpenish(o) ? h('button', { class: 'btn btn--primary', type: 'button', onclick: () => keep(e, true) }, 'Keep and Mark as Met') : null,
        h('button', { class: 'btn' + (all && obOpenish(o) ? '' : ' btn--primary'), type: 'button', onclick: () => keep(e, false) }, 'Keep as Evidence'),
        h('button', { class: 'ob-next-link', type: 'button', onclick: () => dismiss(e) }, 'Not Evidence'))); };

  /* where a suggestion was found, as a small card: Slack channel and thread, or the Outlook email */
  const fetchedFrom = (e) => {
    const slack = e.src === 'slack', app = slack ? 'Slack' : 'Outlook';
    const when = `${obDate(e.at, true)}${e.time ? ', ' + e.time : ''}`;
    const quote = slack ? e.text?.[0] : (e.text || []).find(t => t.length > 50) || e.text?.[0];
    /* lighter (1 Dec): one line for where, who and when; one line of what it said; then any attachment.
       2 Dec ("is there a way to expand the email here"): a click on the card opens the whole message in place, as Outlook's
       reading pane would: who it was from and to, then every paragraph. A second click folds it back. */
    const full = h('div', { class: 'ob-fetch-full' }, h('div', {},
      slack ? null : h('p', { class: 'ob-fetch-hd' }, `From ${e.from}${e.org ? ', ' + e.org : ''}${e.to ? ' · To ' + e.to.split(';').map(x => x.trim()).join(', ') : ''}`),
      ...(e.text || []).map(t => h('p', { class: 'ob-fetch-p' }, t))));
    const tog = h('button', { class: 'ob-fetch-tog', type: 'button', 'aria-expanded': 'false', 'data-tip': slack ? 'Show Full Message' : 'Show Full Email', 'aria-label': slack ? 'Show full message' : 'Show full email',
      html: OB_IC('<path d="m7 10 5 5 5-5"/>', 14) });
    const card = h('div', { class: 'ob-fetch' + (e.text?.length ? ' is-expandable' : '') },
      h('div', { class: 'ob-fetch-h' }, h('img', { class: 'ob-fetch-ic', src: OB_BRAND[e.src], alt: '' }),
        h('span', { class: 'ob-fetch-where' }, h('b', {}, slack ? `#${e.channel}` : e.subject),
          h('span', { class: 'ob-fetch-by' }, ` · ${slack ? e.from : e.sent ? 'to ' + e.to.split(';')[0] : e.from} · ${when}`)),
        h('button', { class: 'ob-fetch-open', type: 'button', 'data-tip': `Open in ${app}`, 'aria-label': `Open in ${app}`,
          html: OB_IC('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>', 14),
          onclick: (k) => { k.preventDefault(); k.stopPropagation(); pbToast(`Opens the ${slack ? 'message' : 'email'} in ${app}`); } }),
        e.text?.length ? tog : null),
      slack && e.thread ? h('div', { class: 'ob-fetch-m' }, `Thread: ${e.thread}${e.replies ? ` · ${e.replies} replies` : ''}`) : null,
      quote ? h('p', { class: 'ob-fetch-q' }, quote) : null,
      e.text?.length ? full : null,
      e.files?.length ? h('div', { class: 'ob-fetch-files' }, ...e.files.map(f => h('span', { class: 'ob-att' }, h('img', { class: 'ob-att-ic', src: obFileArt(f), alt: '' }), h('span', { class: 'ob-att-n' }, f)))) : null);
    if (e.text?.length) card.onclick = (k) => {
      if (k.target.closest('.ob-fetch-open, .ob-att') || String(getSelection())) return;   /* selecting text does not fold it */
      const open = card.classList.toggle('is-open'); tog.setAttribute('aria-expanded', String(open));
      tog.dataset.tip = open ? 'Hide' : (slack ? 'Show Full Message' : 'Show Full Email'); };
    return card;
  };

  /* the evidence form (1 Dec, round 3: "clicking on it, it becomes an evidence"): a find, a kept item or nothing yet, made into
     one record — its name, a description, the files, and the status it leaves the obligation in. The email is not opened here. */
  const evForm = (e) => {
    const isNew = !e, found = e?.state === 'found';
    const dim = h('div', { class: 'pb-dim', onclick: (k) => { if (k.target === dim) close(); } });
    const onKey = (k) => { if (k.key === 'Escape' && !document.querySelector('.menu')) { k.stopPropagation(); close(); } };
    const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
    const field = (label, input) => h('div', { class: 'ob-f' }, h('span', { class: 'ob-f-l' }, label), input);
    const name = h('input', { class: 'ob-evf-name', type: 'text', value: e ? obEvName(e) : '', placeholder: 'Evidence name', 'aria-label': 'Name' });
    const desc = h('textarea', { class: 'ob-evf-desc', rows: '2', placeholder: 'What it shows, and for which part of the clause', 'aria-label': 'Description' });
    /* the description grows with what is typed, so the form never shows an empty box */
    const fit = () => { desc.style.height = 'auto'; desc.style.height = Math.max(44, desc.scrollHeight) + 'px'; };
    desc.addEventListener('input', fit); requestAnimationFrame(fit);
    desc.value = e?.desc || (e?.src === 'note' ? e.text?.[0] || '' : '');
    let files = [...(e?.files || (e?.name && e.src === 'file' ? [e.name] : []))];
    const chips = h('div', { class: 'ob-evf-files' });
    const fileIn = h('input', { type: 'file', multiple: true, hidden: true, onchange: (k) => { for (const f of k.target.files) files.push(f.name); k.target.value = ''; paintFiles(); } });
    /* the same file tag as the evidence list: the file's own mark and its full name, with a remove cross (1 Dec) */
    const paintFiles = () => chips.replaceChildren(...files.map((f, i) => h('span', { class: 'ob-att ob-att--x' }, h('img', { class: 'ob-att-ic', src: obFileArt(f), alt: '' }), h('span', { class: 'ob-att-n' }, f),
      h('button', { class: 'rqx-file-x', type: 'button', 'aria-label': `Remove ${f}`, html: OB_IC('<path d="M7 7l10 10M17 7 7 17"/>', 10), onclick: () => { files.splice(i, 1); paintFiles(); } }))),
      /* no files yet: the full-width light box, as the evidence empty state (1 Dec); with files, a small Attach after them */
      files.length ? h('button', { class: 'ob-evf-att', type: 'button', onclick: (k) => attachFrom(k.currentTarget, k) }, h('span', { html: OB_IC('<path d="M12 5v14M5 12h14"/>', 13) }), 'Attach')
        : h('button', { class: 'ob-evf-att ob-evf-att--first', type: 'button', onclick: (k) => attachFrom(k.currentTarget, k) }, h('span', { html: OB_IC('<path d="M12 5v14M5 12h14"/>', 13) }), 'Attach Files'));
    /* where files come from (1 Dec): this computer, the Vault, or SharePoint — the Vault and SharePoint list what they hold */
    const OB_VAULT_FILES = [...new Set([...OB_CONTRACTS.filter(c => c.cp === ct.cp).map(c => c.file), ...obEvAll(o).flatMap(x => x.files || [])])];
    const OB_SP_FILES = ['Finance / Insurance / PI policy schedule 2026-27.pdf', 'Finance / Insurance / Aldgate – renewal confirmation 2026-27.pdf', 'Finance / Insurance / PI insurance certificate – 2026-27.pdf', 'Legal / Customers / Marlow – supplier onboarding pack.docx'];
    const fromList = (anchor, list) => setTimeout(() => menu(anchor, list.map(f => ({ label: f.split(' / ').pop(), run: () => { const n = f.split(' / ').pop(); if (!files.includes(n)) files.push(n); paintFiles(); } }))), 0);
    function attachFrom(anchor, k) { k.stopPropagation();
      pbWaysMenu(anchor, 'ob-attach', [
        { key: 'pc', name: 'From your computer', icon: () => h('span', { class: 'ob-src-mark', html: OB_IC('<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16.5V20"/>', 16) }) },
        { key: 'vault', name: 'From the Repository', icon: () => h('span', { class: 'ob-src-mark', html: '<svg width="16" height="16"><use href="#i-vault"/></svg>' }) },
        { key: 'sp', name: 'From SharePoint', icon: () => h('img', { class: 'ob-src-mark', src: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDggNDgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxjaXJjbGUgY3g9IjIwLjUiIGN5PSIxNC41IiByPSIxMi41IiBmaWxsPSIjMDM2QzcwIi8+CjxjaXJjbGUgY3g9IjMyIiBjeT0iMjYiIHI9IjExIiBmaWxsPSIjMUE5QkExIi8+CjxjaXJjbGUgY3g9IjIzIiBjeT0iMzYuNSIgcj0iOC41IiBmaWxsPSIjMzdDNkQwIi8+CjxwYXRoIGQ9Ik0yMyAxNUg2LjZBMS42IDEuNiAwIDAgMCA1IDE2LjZ2MTYuOEExLjYgMS42IDAgMCAwIDYuNiAzNUgyM2ExLjYgMS42IDAgMCAwIDEuNi0xLjZWMTYuNkExLjYgMS42IDAgMCAwIDIzIDE1eiIgZmlsbD0iIzAzNzg3QyIvPgo8cGF0aCBkPSJNMTguMSAyMi42YTIuNCAyLjQgMCAwIDAtMS0uOSAzLjQgMy40IDAgMCAwLTEuNS0uMyAzIDMgMCAwIDAtMSAuMTUgMi4yIDIuMiAwIDAgMC0uOC40MiAxLjkgMS45IDAgMCAwLS41LjY1IDEuOSAxLjkgMCAwIDAtLjIuODUgMS43IDEuNyAwIDAgMCAuMi44MyAyLjIgMi4yIDAgMCAwIC42LjYzIDQuOSA0LjkgMCAwIDAgLjkuNTJxLjUuMjQgMS4xLjQ3YTExIDExIDAgMCAxIDEuMi41NSA0LjYgNC42IDAgMCAxIDEgLjcyIDMuMiAzLjIgMCAwIDEgLjcgMSAzLjIgMy4yIDAgMCAxIC4zIDEuNCAzLjUgMy41IDAgMCAxLS40IDEuNzIgMy4zIDMuMyAwIDAgMS0xIDEuMTYgNC4zIDQuMyAwIDAgMS0xLjUuNjYgNy42IDcuNiAwIDAgMS0xLjguMiA3LjUgNy41IDAgMCAxLTIuNC0uNCA0LjYgNC42IDAgMCAxLTEuOC0xLjF2LTIuM2E0IDQgMCAwIDAgMS43IDEuMiA1LjYgNS42IDAgMCAwIDIuMS40IDMuNiAzLjYgMCAwIDAgMS0uMTQgMi42IDIuNiAwIDAgMCAuOC0uNCAxLjkgMS45IDAgMCAwIC42LS42MyAxLjcgMS43IDAgMCAwIC4yLS44MyAxLjggMS44IDAgMCAwLS4yLS45IDIuNCAyLjQgMCAwIDAtLjYtLjY4IDUgNSAwIDAgMC0xLS41NnEtLjUtLjI2LTEuMi0uNTNhMTEgMTEgMCAwIDEtMS4yLS41NyA0LjQgNC40IDAgMCAxLTEtLjcyIDMuMSAzLjEgMCAwIDEtLjYtLjk2IDMuMyAzLjMgMCAwIDEtLjMtMS4zMiAzLjMgMy4zIDAgMCAxIC40LTEuNjYgMy40IDMuNCAwIDAgMSAxLTEuMTQgNC40IDQuNCAwIDAgMSAxLjUtLjY2IDcgNyAwIDAgMSAxLjctLjIgNyA3IDAgMCAxIDIgLjI1IDQuMiA0LjIgMCAwIDEgMS40LjZ6IiBmaWxsPSIjZmZmIi8+Cjwvc3ZnPgo=', alt: '' }) },
      ], (x) => { if (x === 'pc') fileIn.click(); else fromList(anchor, x === 'vault' ? OB_VAULT_FILES : OB_SP_FILES); }, { keyboard: k.detail === 0, small: true }); }
    paintFiles();
    /* the status it leaves the obligation in: Met when Clavia's reading meets the clause, else as it is */
    const ok = e?.checks?.length && e.checks.every(c => c[0]);
    let st = o.status;   /* the form no longer changes the obligation's status */
    const stBtn = obPickField(st, Object.entries(MX_ST.obl).map(([k, v]) => ({ value: k, label: v.label })), (x) => { st = x; },
      (x) => h('span', { class: 'ob-f-pick-v' }, h('span', { class: 'mx-st-mi', style: `color:${MX_ST.obl[x].color}`, html: MX_ST.obl[x].svg }), MX_ST.obl[x].label));
    /* the evidence's status, in the same icon family as the obligations table's status (1 Dec):
       a dashed ring waiting for review, the filled tick accepted, the crossed ring rejected */
    let evSt = !e || e.state !== 'found' ? (e?.state === 'dismissed' ? 'rejected' : 'accepted') : 'accepted';
    const stMark = (k) => h('span', { class: 'mx-st-mi', style: `color:${EV_ST[k][1]}`, html: EV_ST[k][2] });
    const evStBtn = h('button', { class: 'ob-f-in ob-f-pick', type: 'button', 'aria-haspopup': 'menu' });
    const paintEvSt = () => evStBtn.replaceChildren(h('span', { class: 'ob-f-pick-v' }, stMark(evSt), EV_ST[evSt][0]),
      h('span', { class: 'ob-f-pick-c', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>' }));
    evStBtn.onclick = (k) => { k.stopPropagation(); pbWaysMenu(evStBtn, 'ob-evst', Object.keys(EV_ST).map(x => ({ key: x, name: EV_ST[x][0], on: x === evSt, icon: () => stMark(x) })),
      (x) => { evSt = x; paintEvSt(); }, { keyboard: k.detail === 0, small: true }); };
    paintEvSt();
    /* no owner in the form (1 Dec): whoever adds it is who the card shows */
    const msg = h('p', { class: 'ob-f-msg', hidden: true }, 'Give it a name.');
    const save1 = () => {
      const t = name.value.trim(), d = desc.value.trim();
      if (!t) { msg.hidden = false; name.focus(); return; }
      if (st === 'waived' && st !== o.status && !d) { msg.textContent = 'Say why it is waived in the description.'; msg.hidden = false; desc.focus(); return; }
      const was = structuredClone(o), wasEv = structuredClone(ev);
      let it = e && !e.derived ? e : null;
      if (!it) { it = { id: 'u' + Date.now(), src: files.length ? 'file' : 'note', at: obToday() }; ev.push(it); }
      const before = it.state;
      Object.assign(it, { title: t, desc: d || null, files, state: evSt === 'accepted' ? 'kept' : evSt === 'rejected' ? 'dismissed' : 'found', name: files[0] || it.name || null });
      if (before === 'kept' && it.state !== 'kept') obLog(o, USER.name, `changed «${t}» from «Accepted» to «${EV_ST[evSt][0]}»`);
      if (before !== 'kept') { it.by = USER.name; it.keptAt = obToday(); }
      obLog(o, USER.name, before === 'kept' ? `edited the evidence «${t}»` : found ? `added «${t}» as evidence, from ${it.src === 'slack' ? 'Slack' : 'Outlook'}` : `added «${t}» as evidence${files.length ? ` with ${files.length === 1 ? '1 file' : files.length + ' files'}` : ''}`);
      let next = null;
      if (st !== o.status) {
        if (st === 'met') next = obSetMet(o, { evidence: files[0] || null, note: d || t, log: 'marked this as met' }, null, true);
        else if (st === 'waived') { o.status = 'waived'; o.waived = { by: USER.name, at: obToday(), reason: d }; obLog(o, USER.name, `waived this: “${d}”`); }
        else { const was = o.status; o.status = st; delete o.met; delete o.waived; obLog(o, USER.name, `changed the status from «${MX_ST.obl[was].label}» to «${MX_ST.obl[st].label}»`); }
      }
      save(); close(); repaint();
      evUndo(st === 'met' && was.status !== 'met' ? (next ? `Met. The next one is due ${obDate(next.due, true)}` : `${o.id} is met`) : before === 'kept' ? 'Evidence saved' : 'Added as evidence', was, wasEv, next);
    };
    /* where it came from, as one line: the source's mark, its subject, who and when — not the email itself */
    const from = e && (e.src === 'outlook' || e.src === 'slack') ? h('div', { class: 'ob-evf-src' }, evMark(e),
      h('span', { class: 'rqp-person-t' }, h('span', { class: 'rqp-pc-n' }, e.src === 'outlook' ? e.subject : `#${e.channel}`),
        h('span', { class: 'rqp-pc-r' }, `${e.from}${e.org ? ', ' + e.org : ''} · ${obDate(e.at, true)}`))) : null;
    dim.append(h('div', { class: 'pb-dlg ob-dlg ob-new', role: 'dialog', 'aria-modal': 'true', 'aria-label': isNew || found ? 'Add Evidence' : 'Evidence' },
      /* lighter (1 Dec: "looking cluttered"): the name and description are written straight onto the page, no boxes;
         status, owner and files are quiet rows of label and value; no rules above or below */
      h('header', { class: 'ob-new-h ob-evf-h' }, h('span', { class: 'ob-evf-kicker' }, isNew || found ? 'Add Evidence' : 'Evidence')),
      h('div', { class: 'ob-new-b ob-evf' }, msg, name, desc,
        h('div', { class: 'ob-evf-rows' },
          h('div', { class: 'ob-evf-row' }, h('span', { class: 'ob-evf-l' }, 'Status'), evStBtn),
          /* Fetched from (1 Dec): only when the item came from somewhere — a mini card of the message or email it was
             found in: the app's mark, the channel and thread or the email, who and when, a line of what it said, and
             what was attached there */
          e && (e.src === 'slack' || e.src === 'outlook') ? h('div', { class: 'ob-evf-row is-top' }, h('span', { class: 'ob-evf-l' }, 'Fetched from'), fetchedFrom(e)) : null,
          h('div', { class: 'ob-evf-row is-top' }, h('span', { class: 'ob-evf-l' }, 'Files'), h('div', { class: 'ob-evf-fv' }, chips, fileIn)))),
      /* the actions in a footer (1 Dec: "these should come in footer") */
      h('footer', { class: 'ob-new-f' },
        h('button', { class: 'pb-btn', type: 'button', onclick: close }, 'Cancel'),
        h('button', { class: 'pb-btn pb-btn--primary', type: 'button', onclick: save1 }, isNew || found ? 'Add Evidence' : 'Save'))));
    document.body.append(dim);
    addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => name.focus());
  };

  /* the evidence box: attach, write, pick the status it leaves, save. One record, and the activity says so */
  const evBox = h('textarea', { class: 'mx-reply-in', rows: '1', placeholder: 'Add a note or attach proof', 'aria-label': 'Add evidence' });
  let evFiles = [], evSt = null;
  const evChips = h('div', { class: 'rqx-c-files', hidden: true });
  const evSave = h('button', { class: 'btn btn--primary ob-ev-save', type: 'button', disabled: true }, 'Save');
  const evStBtn = h('button', { class: 'ob-ev-st', type: 'button', 'aria-haspopup': 'menu' });
  const evReady = () => { evSave.disabled = !evBox.value.trim() && !evFiles.length && (!evSt || evSt === o.status); };
  const paintSt = () => { const k = evSt || o.status, v = MX_ST.obl[k];
    evStBtn.replaceChildren(h('span', { class: 'mx-st-mi', style: `color:${v.color}`, html: v.svg }), h('span', {}, v.label), h('span', { class: 'mx-atty-chev', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>' })); };
  evStBtn.onclick = (e) => { e.stopPropagation(); pbWaysMenu(evStBtn, 'mx-st', Object.entries(MX_ST.obl).map(([k, v]) => ({ key: k, name: v.label, on: k === (evSt || o.status),
    icon: () => h('span', { class: 'mx-st-mi', style: `color:${v.color}`, html: v.svg }) })), (k) => { evSt = k; paintSt(); evReady(); }, { small: true }); };
  const paintEvFiles = () => { evChips.replaceChildren(...evFiles.map((f, i) => h('span', { class: 'rqx-file' }, mxTile('file', mxExt(f)),
    h('span', { class: 'rqx-file-n' }, f.replace(/\.(docx?|pdf|txt|md|xlsx|msg|png|jpe?g)$/i, '')),
    h('button', { class: 'rqx-file-x', type: 'button', 'aria-label': `Remove ${f}`, html: OB_IC('<path d="M7 7l10 10M17 7 7 17"/>', 10), onclick: () => { evFiles.splice(i, 1); paintEvFiles(); } }))));
    evChips.hidden = !evFiles.length; evReady(); };
  const evFileIn = h('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => { for (const f of e.target.files) evFiles.push(f.name); e.target.value = ''; paintEvFiles(); evBox.focus(); } });
  const evAtt = h('button', { class: 'rqx-c-b', type: 'button', 'aria-label': 'Attach', 'data-tip': 'Attach', html: OB_IC('<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>', 15), onclick: () => evFileIn.click() });
  evBox.oninput = evReady;
  evSave.onclick = () => {
    const text = evBox.value.trim(), files = [...evFiles], k = evSt && evSt !== o.status ? evSt : null;
    if (!text && !files.length && !k) return;
    if (k === 'waived' && !text) { obWaive(o, repaint); return; }
    const was = structuredClone(o), wasEv = structuredClone(ev);
    if (text || files.length) {
      ev.push({ id: 'u' + Date.now(), src: files.length ? 'file' : 'note', state: 'kept', by: USER.name, keptAt: obToday(), at: obToday(),
        time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), name: files[0] || null, files, text: text ? [text] : [] });
      obLog(o, USER.name, files.length ? `added ${files.join(', ')} as evidence${text ? `: “${text}”` : ''}` : `added a note to the evidence: “${text}”`);
    }
    let next = null;
    if (k === 'met') next = obSetMet(o, { evidence: files[0] || null, note: text || null, log: 'marked this as met' }, null, true);
    else if (k === 'waived') { o.status = 'waived'; o.waived = { by: USER.name, at: obToday(), reason: text }; obLog(o, USER.name, `waived this: “${text}”`); }
    else if (k) { const was = o.status; o.status = k; delete o.met; delete o.waived; obLog(o, USER.name, `changed the status from «${MX_ST.obl[was].label}» to «${MX_ST.obl[k].label}»`); }
    evBox.value = ''; evFiles = []; evSt = null; save(); repaint();
    evUndo(k ? `Saved. ${o.id} is ${MX_ST.obl[o.status].label.toLowerCase()}` : 'Evidence added', was, wasEv, next);
  };
  const evCompose = () => { paintSt(); paintEvFiles();
    return h('div', { class: 'mx-rq-composer rqx-compose rqx-compose--rich ob-compose ob-ev-compose' }, evChips,
      h('div', { class: 'rqx-c-row' }, evAtt, evBox), h('div', { class: 'ob-ev-foot' }, h('span', { class: 'ob-ev-foot-l' }, 'Status'), evStBtn, evSave), evFileIn); };

  const evidenceTab = () => {
    const found = evFound(), kept = evKept();
    return [
      found.length ? h('section', { class: 'rqv' }, h('h3', { class: 'rqv-h' }, 'Suggested'), h('div', { class: 'ob-evcs' }, ...found.map(evCard))) : null,
      /* as Intake's Documents tab (1 Dec): the list, or a line saying there is none, then the add row under it */
      h('section', { class: 'rqv' }, h('h3', { class: 'rqv-h' }, 'Evidence'),
        kept.length || evRejected().length ? h('div', { class: 'ob-evcs' }, ...[...kept, ...evRejected()].map(evCard)) : h('p', { class: 'rqp-empty' }, 'No evidence yet.'),
        h('button', { class: 'rqp-addsh rqp-addsh--drop', type: 'button', onclick: () => evForm(null) },
          h('span', { class: 'rqp-addsh-ic', html: OB_IC('<path d="M12 6v12M6 12h12"/>', 14) }), h('span', {}, 'Add evidence')))].filter(Boolean);
  };

  /* Overview, as Intake's: Clavia's summary, the next step, the clauses, the evidence, the last few things that happened */
  const summary = () => {
    /* Reasoning (1 Dec): not a summary — why Clavia flagged this as an obligation, and where it was read from.
       Each line is built from the clauses themselves: the binding sentence, its "will / must" and its time limit. */
    const clOf = (c) => obContract(c.contract).clauses.find(x => x.no === c.clause);
    const pts = [];
    let intro = o.summary;
    if (cites.length) {
      const c1 = cites[0], ct1 = obContract(c1.contract), cl1 = clOf(c1);
      const bind = obBinding(cl1.text, o);
      const modal = (/\b(must not|may not|will not|shall not|must|shall|will|agrees? to)\b/i.exec(bind)?.[1] || 'will').toLowerCase();
      const limit = [/within [a-z\-]+(?: \(\d+\))? (?:Business Days|days|hours|months)(?: [a-z ]+?(?=[,.]|$))?/i, /at least [a-z\-]+(?: \(\d+\))? (?:Business Days|days|months)(?: before [a-z\- ]+)?/i,
        /by \d{1,2} [A-Z][a-z]+/, /each (?:year|month|quarter)/i, /before [a-z ]+/i].map(r => r.exec(bind)?.[0]).find(Boolean);
      const party = o.by === 'us' ? 'us' : ct1.cp;
      /* plain and factual (write-factual-content, 1 Dec): who must act, under which clause, and whether a deadline is set */
      intro = `This is an obligation because ${obRef(cl1.no)} of the ${ct1.short} with ${ct1.cp} requires ${party} to act${limit ? ' by a set deadline' : ''}.`;
      /* where it was read from: every citation, by document */
      const docs = []; cites.forEach((c, i) => { let d = docs.find(x => x.c === c.contract); if (!d) docs.push(d = { c: c.contract, nos: [] }); d.nos.push(clOf(c).no); });
      const list = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
      const theDoc = (c) => /^Order Form/.test(obContract(c).short) ? obContract(c).short : `the ${obContract(c).short}`;
      pts.push(['Source', `${cites.length > 1 ? 'Clauses' : 'Clause'} ${list(docs.map(d => `${list(d.nos.map(obNoText))} of ${theDoc(d.c)}`))}, signed ${list([...new Set(docs.map(d => obContract(d.c).signed))])}.`, cites.map((c, i) => i + 1)]);
      pts.push(['Wording', `The clause says “${modal}”${limit ? ` and sets a deadline: ${limit.replace(/\s+$/, '')}` : ''}. ${o.by === 'us' ? 'This is a requirement on us, not an option.' : `This is a requirement on ${ct1.cp}. We track it and follow up if it is late.`}`, [1]]);
      if (o.due || o.when) pts.push(['Due date', o.due ? `${obLong(o.due)}, from ${obRef(cl1.no)}.${o.every ? ` Repeats ${o.every.toLowerCase()}.` : ''}` : `${o.when}. No date is set until it happens.`, [1]]);
      if (o.why) pts.push(['If missed', o.why.replace(/^\d+ days? late:\s*/, '').replace(/^./, c => c.toUpperCase()).replace(/\.?$/, '.'), citesFor('missed')]);
      if (docs.length > 1 && o.governs) pts.push(['Which applies', o.governs, citesFor('sources')]);
    }
    const box = h('section', { class: 'rqp-ai' + (ob.aiFold ? ' is-folded' : '') });
    const head = h('button', { class: 'rqp-ai-h', type: 'button', 'aria-expanded': String(!ob.aiFold), onclick: () => {
      ob.aiFold = !ob.aiFold; box.classList.toggle('is-folded', !!ob.aiFold); head.setAttribute('aria-expanded', String(!ob.aiFold)); } },
      h('span', { class: 'rqp-ai-star', html: SPARK_ONE }), h('span', {}, 'Reasoning'), h('span', { class: 'rqp-ai-chev', html: OB_IC('<path d="m7 10 5 5 5-5"/>', 14) }));
    box.append(head, h('div', { class: 'rqp-ai-body' }, h('div', { class: 'rqp-ai-t' }, h('p', { class: 'rqp-ai-intro' }, intro, cites.length ? citeMarks([1]) : null),
      pts.length ? h('ul', { class: 'rqp-ai-pts' }, ...pts.map(([k, t, ns]) => h('li', {}, h('b', {}, k), ' ', t, ns?.length ? citeMarks(ns) : null))) : null)));
    return box;
  };
  const viewAll = (k) => h('button', { class: 'rqv-all', type: 'button', onclick: () => setTab(k) }, 'View all', h('span', { html: OB_IC('<path d="M9 6l6 6-6 6"/>', 12) }));
  /* Evidence on the Overview (1 Dec, round 2): one simple card each — what it is, what came with it, who, and where it stands */
  /* an evidence row (1 Dec, round 4: "more finesse — title and description and then attachments"):
     title with its status at the right, who and when under it, the description, then the attachments */
  const evCard = (e) => {
    const kept = e.state === 'kept';
    const who = e.state === 'found' ? e.from : (e.by === USER.name ? 'You' : e.by || e.from);   /* name · date, nothing else (1 Dec) */
    const x = h('button', { class: 'ob-evc-x', type: 'button', 'aria-label': kept ? 'Remove from evidence' : 'Not evidence', 'data-tip': kept ? 'Remove from Evidence' : 'Not Evidence',
      html: OB_IC('<path d="M6 6l12 12M18 6 6 18"/>', 14), onclick: (k) => { k.stopPropagation(); kept ? unkeep(e) : dismiss(e); } });
    return h('div', { class: 'ob-evc', role: 'button', tabindex: '0', 'data-ev': e.id, onclick: () => ctx.openEvidence(e), onkeydown: (k) => { if (k.key === 'Enter') ctx.openEvidence(e); } },
      /* the round mark is the status, and a click changes it (1 Dec: "that acts as status as well") */
      (() => { const m = evMark(e); m.setAttribute('role', 'button'); m.tabIndex = 0; m.removeAttribute('aria-hidden');
        m.setAttribute('aria-label', `Status: ${EV_ST[evStOf(e)][0]}. Change`); m.dataset.tip = EV_ST[evStOf(e)][0];
        m.onclick = (k) => { k.stopPropagation(); pbWaysMenu(m, 'ob-evst-row', Object.keys(EV_ST).map(x => ({ key: x, name: EV_ST[x][0], on: x === evStOf(e),
          icon: () => h('span', { class: 'mx-st-mi', style: `color:${EV_ST[x][1]}`, html: EV_ST[x][2] }) })), (x) => {
          if (x === evStOf(e)) return; const was = structuredClone(o), wasEv = structuredClone(ev), from = EV_ST[evStOf(e)][0];
          e.state = x === 'accepted' ? 'kept' : x === 'rejected' ? 'dismissed' : 'found'; if (x === 'accepted' && !e.by) { e.by = USER.name; e.keptAt = obToday(); }
          obLog(o, USER.name, `changed «${obEvName(e)}» from «${from}» to «${EV_ST[x][0]}»`); save(); repaint(); evUndo(`Marked ${EV_ST[x][0].toLowerCase()}`, was, wasEv, null); }, { small: true });
          /* the mark sits at the left edge: open the menu from its left, not right-aligned to it */
          const mm = document.querySelector('.menu.pb-ways[data-for="ob-evst-row"]'), r = m.getBoundingClientRect(); if (mm) mm.style.left = Math.min(r.left - 4, innerWidth - mm.offsetWidth - 12) + 'px'; };
        return m; })(),
      h('div', { class: 'ob-evc-main' },
        h('div', { class: 'ob-evc-h' }, h('span', { class: 'ob-evc-n' }, obEvName(e)),
          /* found by Clavia and not yet decided (1 Dec): a quiet "Suggested" tag after the title */
          e.state === 'found' ? h('span', { class: 'ob-sugg' }, h('span', { class: 'ob-sugg-ic', html: SPARK_ONE }), 'Suggested') : null,
          /* the status as the table shows it (1 Dec): its icon and its word, no tag */
        null),   /* the status is the round mark at the left now */   /* the status ends the row on the right edge; Not Evidence / Remove live in the form */
        h('div', { class: 'ob-evc-m' },
          /* a suggestion shows where it was found (1 Dec): the app's mark and the channel or "Outlook", then who and when */
          e.state === 'found' && (e.src === 'slack' || e.src === 'outlook') ? [h('span', { class: 'ob-evc-src' }, h('img', { src: OB_BRAND[e.src], alt: '' }), e.src === 'slack' ? `#${e.channel}` : 'Outlook'), h('span', { class: 'mt-sep' }, '·')] : null,
          who, h('span', { class: 'mt-sep' }, '·'), obDate(kept ? (e.keptAt || e.at) : e.at, true)),
        e.desc ? h('p', { class: 'ob-evc-t' }, e.desc) : null,
        e.files?.length ? h('div', { class: 'ob-evc-files' }, ...e.files.map(f => h('span', { class: 'ob-att' }, h('img', { class: 'ob-att-ic', src: obFileArt(f), alt: '' }), h('span', { class: 'ob-att-n' }, f)))) : null));
  };
  /* the empty state, as the comments pane's (1 Dec): a dashed outline, a small round mark, one line and one hint */
  /* empty (1 Dec, round 3): one centred line, Add Evidence, and the whole light box is the button */
  const evEmpty = () => h('button', { class: 'ob-ev-empty', type: 'button', onclick: () => evForm(null) },
    h('span', { html: OB_IC('<path d="M12 5v14M5 12h14"/>', 13) }), 'Add Evidence');
  const recentEv = () => { const list = [...evFound(), ...evKept(), ...evRejected()];
    return h('section', { class: 'rqv rqv-recent ob-hov' }, h('div', { class: 'rqv-hrow' }, h('h3', { class: 'rqv-h' }, 'Evidence'),
        /* on hover (1 Dec): add one here, or see them all in the Evidence tab */
        /* none yet: the empty box has the one action, so the heading shows none (1 Dec) */
        list.length ? h('span', { class: 'ob-hacts' }, h('button', { class: 'rqv-all', type: 'button', onclick: () => evForm(null) }, h('span', { html: OB_IC('<path d="M12 5v14M5 12h14"/>', 12) }), 'Add New'), viewAll('evidence')) : null),
      list.length ? h('div', { class: 'ob-evcs' }, ...list.slice(0, 3).map(evCard)) : evEmpty()); };
  const recentAct = () => { const rows = actRows().slice(0, 5); if (!rows.length) return null;
    return h('section', { class: 'rqv rqv-recent' }, h('div', { class: 'rqv-hrow' }, h('h3', { class: 'rqv-h' }, 'Recent Activity'), viewAll('activity')),
      h('div', { class: 'rqa rqv-acts ob-rqa' }, ...rows.map((r, n) => {
        /* the same person twice in a row is one entry: the face once, then a pip (as Intake) */
        const p = rows[n - 1], quiet = (x) => x[4] !== 'note' && !/^noted/.test(x[2]);
        const row = entry(r, !!(p && p[1] === r[1] && quiet(p) && quiet(r) && p[0] === r[0]), n === rows.length - 1);
        const t = row.querySelector('.rqx-time'); if (t) t.textContent = r[0] === obToday() ? timeOf(r[0], r[3], r[2]) : obDate(r[0], true); return row; }))); };

  const paintBody = () => {
    const n = evKept().length + evFound().length; evN.textContent = n ? String(n) : '';
    body.replaceChildren(...(tab === 'activity' ? [activity()] : tab === 'evidence' ? evidenceTab() : tab === 'details' ? details()
      : [checkBar(), summary(), OB_FX_NEXT && (obV() === 2 || !obOpenish(o)) ? obNext(o, ctx) : null, source(), recentEv(), recentAct()].filter(Boolean)));
  };

  const paintLeft = () => {
    const st = obStatusBtn(o, repaint); st.classList.add('rqp-stage');
    const d = obDueText(o);
    leftIn.replaceChildren(
      h('div', { class: 'br-top' },
        h('button', { class: 'br-back', type: 'button', onclick: () => { mxClose('obligations'); go('obligations'); } },
          h('span', { class: 'br-back-a', html: OB_IC('<path d="M19 12H5M11 6l-6 6 6 6"/>', 15) }), OB_NAME),
        h('div', { class: 'br-top-r' }, more)),
      h('h1', { class: 'br-title ob-title' }, o.title),
      /* one line under the title, as in Intake: the reference, who it is with, when it is due */
      h('div', { class: 'br-meta rqp-meta ob-meta' },
        h('span', { class: 'rqp-id' }, o.id), h('span', { class: 'mt-sep' }, '·'),
        obCp(ct.cp), h('span', { class: 'mt-sep' }, '·'),
        h('span', { class: 'rqp-due' }, o.due ? 'Due ' : '', h('span', { class: 'ob-due ' + (d.cls || '') }, o.due ? (d.cls && d.cls !== 'is-done' ? d.t : obDate(o.due, true)) : o.when))),
      /* owner, risk and status in one row under the title (1 Dec): the three things changed most */
      h('div', { class: 'rqp-ctl ob-ctl' }, obOwnerBtn(o, repaint), riskBtn(false), st),
      tabs, body);
    paintBody();
    requestAnimationFrame(placeInk);
  };

  /* ── right: the contract at the clause, the draft, or the evidence ── */
  const page = h('div', { class: 'doc-page rqp-page ob-doc' });
  const scroll = h('div', { class: 'rqp-scroll' }, page);
  const bar = h('header', { class: 'rqp-bar' });
  const right = h('section', { class: 'rqp-right ob-right' }, bar, h('div', { class: 'rqp-docbody' }, scroll));
  const toHit = (smooth) => requestAnimationFrame(() => {
    const m = page.querySelector('.ob-hit'); if (!m) return;
    scroll.scrollTo({ top: Math.max(0, m.offsetTop - scroll.clientHeight / 3), behavior: smooth ? 'smooth' : 'auto' });
    m.classList.remove('is-flash'); void m.offsetWidth; m.classList.add('is-flash');
  });
  let docAt = { contract: o.contract, clause: o.clause };
  const showContract = (at) => { if (at) docAt = at; pane = 'contract'; paintRight(); const shut = grid.classList.contains('is-doc-hidden'); openPane();
    /* a closed pane unfolds first (340ms), then the page goes to the clause */
    setTimeout(() => toHit(true), shut ? 380 : 0); if (tab === 'overview') paintBody(); };
  /* the document is closed until something on the page is clicked (1 Dec) */
  const openPane = () => { grid.classList.remove('is-doc-hidden'); grid.classList.add('show-doc'); };
  const closePane = () => { grid.classList.add('is-doc-hidden'); grid.classList.remove('show-doc'); };
  const paintRight = () => {
    /* the document in front: the governing one, or the other source when its clause was clicked (1 Dec) */
    const dc = obContract(docAt.contract), dcSigned = (() => { const d = new Date(dc.signed + ' 12:00'); return isNaN(d) ? '2026-01-01' : obIso(d); })();
    const seg = draft || evidence ? h('div', { class: 'ob-seg', role: 'tablist' },
      h('button', { class: 'ob-seg-b', type: 'button', role: 'tab', 'aria-selected': String(pane === 'contract'), onclick: () => showContract() }, 'Contract'),
      draft ? h('button', { class: 'ob-seg-b', type: 'button', role: 'tab', 'aria-selected': String(pane === 'draft'), onclick: () => { pane = 'draft'; paintRight(); } },
        o.sentText ? draft.tab.replace(/^Draft /, 'Sent ').replace(/^Reminder$/, 'Sent reminder').replace(/^Break notice$/, 'Served notice') : draft.tab) : null,
      evidence ? h('button', { class: 'ob-seg-b', type: 'button', role: 'tab', 'aria-selected': String(pane === 'evidence'), onclick: () => { pane = 'evidence'; paintRight(); } }, 'Evidence') : null) : null;
    const file = pane === 'draft' ? draft.file : pane === 'evidence' ? (typeof evidence === 'object' ? obEvName(evidence) : evidence) : dc.file;
    bar.replaceChildren(
      h('div', { class: 'rqp-bar-l ob-bar-l' },
        seg || h('span', { class: 'ob-bar-file' }, h('span', { class: 'ob-bar-ic', html: OB_FILE_IC }),
          h('span', { class: 'ob-bar-n', 'data-tip': dc.file }, dc.name), h('span', { class: 'ob-bar-s' }, `Signed ${dc.signed}`))),
      h('div', { class: 'rqp-bar-r' },
        pane === 'draft' && obOpenish(o) && !o.sent ? h('button', { class: 'rqp-tool rqp-tool--word', type: 'button', 'data-tip': 'Open in Word', 'aria-label': 'Open in Word',
          onclick: () => pbToast(`Opening ${draft.file.replace(/\.(pdf|msg)$/, '.docx')} in Word`) }, h('img', { src: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz48c3ZnIGlkPSJ1dWlkLTcwZDM1MWMzLTlkNTItNGQ5Yy1iZjg3LWExZjBhOGViNTg1NiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayIgdmlld0JveD0iMCAwIDM1IDM2Ij4KPHRpdGxlPk1pY3Jvc29mdCBXb3JkIDIwMjUgbG9nbyAtIEJyYW5kbG9nb3MubmV0PC90aXRsZT48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtZWQyYThlYjgtZmNlMC00YmRlLTk1MmItODZlYzhlMjQxZWU5IiBjeD0iLTYxOS4yOSIgY3k9IjQ4OC44NCIgZng9Ii02MTkuMjkiIGZ5PSI0ODguODQiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjk0OTUuNzQgOTg4NS44OSkgc2NhbGUoNDcuNTcgLTIwLjE1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjE4IiBzdG9wLWNvbG9yPSIjMTY1N2Y0Ii8+PHN0b3Agb2Zmc2V0PSIuNTciIHN0b3AtY29sb3I9IiMwMDM2YzQiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0idXVpZC0wNzk0MzU4MC02NDNlLTQ2MTEtYjEwMi1mMWZjODY4YmQwMTMiIHgxPSI1IiB5MT0iOTciIHgyPSIyNy45NyIgeTI9Ijk3IiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMTE2KSBzY2FsZSgxIC0xKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzY2YzBmZiIvPjxzdG9wIG9mZnNldD0iLjI2IiBzdG9wLWNvbG9yPSIjMDA5NGYwIi8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtNDkwMWU5NWMtNTRiMS00ZDhiLWJmMTQtMGU5YzdiYjkwYjg3IiBjeD0iLTYzNy43MiIgY3k9IjUxNy45OCIgZng9Ii02MzcuNzIiIGZ5PSI1MTcuOTgiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTQwMDE3Ljk2IC0xMjIyNS4zNCkgcm90YXRlKDEzMy41NSkgc2NhbGUoMjkuMzYgLTcyLjMyKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjE0IiBzdG9wLWNvbG9yPSIjZDQ3MWZmIi8+PHN0b3Agb2Zmc2V0PSIuODMiIHN0b3AtY29sb3I9IiM1MDlkZjUiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJ1dWlkLTk5ODhiOTc0LTA3ZmUtNDdlZS05OTE5LTM2NjBjNDViZjE1MCIgY3g9Ii02MTEuNzYiIGN5PSI1MTQuMTgiIGZ4PSItNjExLjc2IiBmeT0iNTE0LjE4IiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC01MjIzNC41NyAxMTQxMS40Nykgcm90YXRlKDkwKSBzY2FsZSgxOC42MiAtMTAxLjY1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjI4IiBzdG9wLWNvbG9yPSIjNGYwMDZmIiBzdG9wLW9wYWNpdHk9IjAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM0ZjAwNmYiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0idXVpZC0wOTgzNzE0ZC02ZWZlLTQyMDMtYjhkYS0xNzBmMzhmZTcyMjUiIHgxPSI1IiB5MT0iMTA3LjIyIiB4Mj0iMzUiIHkyPSIxMDYuNzIiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMTYpIHNjYWxlKDEgLTEpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjOWRlYWZmIi8+PHN0b3Agb2Zmc2V0PSIuMiIgc3RvcC1jb2xvcj0iIzNiZDVmZiIvPjwvbGluZWFyR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJ1dWlkLWNhMmViMWMzLTRmNjItNDcxOS04ODBhLTc1YzMzNjI1Yzg3YiIgY3g9Ii02NTAuMjciIGN5PSI1MTUuMzQiIGZ4PSItNjUwLjI3IiBmeT0iNTE1LjM0IiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNjkyMS40NyAtMzEwODkuNDIpIHJvdGF0ZSgxNjYuODUpIHNjYWxlKDI5LjQ5IC03MC42NCkiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9Ii4wNiIgc3RvcC1jb2xvcj0iI2U0YTdmZSIvPjxzdG9wIG9mZnNldD0iLjU0IiBzdG9wLWNvbG9yPSIjZTRhN2ZlIiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0idXVpZC1iMDI5ODU0NC00NTI5LTQwZTktOGMyNy01N2E1NTAxZmUzOTAiIGN4PSItNjAwLjgiIGN5PSI1MTUuNTgiIGZ4PSItNjAwLjgiIGZ5PSI1MTUuNTgiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTM2My41IDE3ODc4Ljk5KSByb3RhdGUoNDUpIHNjYWxlKDIyLjYzIC0yMi42MykiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9Ii4wOCIgc3RvcC1jb2xvcj0iIzM2N2FmMiIvPjxzdG9wIG9mZnNldD0iLjg3IiBzdG9wLWNvbG9yPSIjMDAxYThmIi8+PC9yYWRpYWxHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtNmYyNTg5OWYtZmNiNS00MTQxLWFiMDctYjYxYTI1YmY5M2ZmIiBjeD0iLTU5OC4wNCIgY3k9IjU1Ny4yNCIgZng9Ii01OTguMDQiIGZ5PSI1NTcuMjQiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTcxMDUuMTIgNjcyNC42KSByb3RhdGUoOTApIHNjYWxlKDExLjIgLTEyLjc3KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjU5IiBzdG9wLWNvbG9yPSIjMjc2M2U1IiBzdG9wLW9wYWNpdHk9IjAiLz48c3RvcCBvZmZzZXQ9Ii45NyIgc3RvcC1jb2xvcj0iIzU4YWFmZSIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9Ik01LDI3LjA5bDE0LTE3LjA5LDE2LDExLjExdjExLjM5YzAsMS45My0xLjU3LDMuNS0zLjUsMy41SDExYy0zLjMxLDAtNi0yLjY5LTYtNnYtMi45MVoiIHN0eWxlPSJmaWxsOnVybCgjdXVpZC1lZDJhOGViOC1mY2UwLTRiZGUtOTUyYi04NmVjOGUyNDFlZTkpOyIvPjxwYXRoIGQ9Ik01LDE1LjA0YzAtMi40OSwyLjAxLTQuNSw0LjUtNC41aDIwLjM5bDUuMTEtMi41NHYxMi41YzAsMS45My0xLjU3LDMuNS0zLjUsMy41SDExYy0zLjMxLDAtNiwyLjY5LTYsNnYtMTQuOTZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtMDc5NDM1ODAtNjQzZS00NjExLWIxMDItZjFmYzg2OGJkMDEzKTsiLz48cGF0aCBkPSJNNSwxNS4wNGMwLTIuNDksMi4wMS00LjUsNC41LTQuNWgyMC4zOWw1LjExLTIuNTR2MTIuNWMwLDEuOTMtMS41NywzLjUtMy41LDMuNUgxMWMtMy4zMSwwLTYsMi42OS02LDZ2LTE0Ljk2WiIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLTQ5MDFlOTVjLTU0YjEtNGQ4Yi1iZjE0LTBlOWM3YmI5MGI4Nyk7IGZpbGwtb3BhY2l0eTouNjsiLz48cGF0aCBkPSJNNSwxNS4wNGMwLTIuNDksMi4wMS00LjUsNC41LTQuNWgyMC4zOWw1LjExLTIuNTR2MTIuNWMwLDEuOTMtMS41NywzLjUtMy41LDMuNUgxMWMtMy4zMSwwLTYsMi42OS02LDZ2LTE0Ljk2WiIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLTk5ODhiOTc0LTA3ZmUtNDdlZS05OTE5LTM2NjBjNDViZjE1MCk7IGZpbGwtb3BhY2l0eTouMTsiLz48cGF0aCBkPSJNNSw2QzUsMi42OSw3LjY5LDAsMTEsMGgyMC41YzEuOTMsMCwzLjUsMS41NywzLjUsMy41djVjMCwxLjkzLTEuNTcsMy41LTMuNSwzLjVIMTFjLTMuMzEsMC02LDIuNjktNiw2VjZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtMDk4MzcxNGQtNmVmZS00MjAzLWI4ZGEtMTcwZjM4ZmU3MjI1KTsiLz48cGF0aCBkPSJNNSw2QzUsMi42OSw3LjY5LDAsMTEsMGgyMC41YzEuOTMsMCwzLjUsMS41NywzLjUsMy41djVjMCwxLjkzLTEuNTcsMy41LTMuNSwzLjVIMTFjLTMuMzEsMC02LDIuNjktNiw2VjZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtY2EyZWIxYzMtNGY2Mi00NzE5LTg4MGEtNzVjMzM2MjVjODdiKTsgZmlsbC1vcGFjaXR5Oi44OyIvPjxyZWN0IHk9IjE3IiB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHJ4PSIzLjI1IiByeT0iMy4yNSIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLWIwMjk4NTQ0LTQ1MjktNDBlOS04YzI3LTU3YTU1MDFmZTM5MCk7Ii8+PHJlY3QgeT0iMTciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgcng9IjMuMjUiIHJ5PSIzLjI1IiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtNmYyNTg5OWYtZmNiNS00MTQxLWFiMDctYjYxYTI1YmY5M2ZmKTsgZmlsbC1vcGFjaXR5Oi42NTsiLz48cGF0aCBkPSJNMTMuNDksMjAuNDNsLTEuOTcsOS4xNGgtMi4zNXMtMS4xNi01LjQ4LTEuMTYtNS40OGwtMS4yMiw1LjQ5aC0yLjM4bC0xLjg5LTkuMTRoMS45NGwxLjE3LDYuMDMsMS4xNi02LjAzaDIuMzhsMS4yMSw2LjAzLDEuMTQtNi4wM2gxLjk3WiIgc3R5bGU9ImZpbGw6I2ZmZjsiLz48L3N2Zz4=', alt: '' })) : null,
        h('button', { class: 'rqp-tool rqp-tool--icon', type: 'button', 'aria-label': 'Download', 'data-tip': 'Download',
          html: OB_IC('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 17v1.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V17"/>'),
          onclick: () => pbToast(`Downloading ${typeof file === 'string' ? file : obEvName(file)}`) }),
        /* the document folds away and the page takes the width again */
        h('button', { class: 'rqp-fold', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: OB_IC('<path d="M6 6l12 12M18 6 6 18"/>', 16),
          onclick: () => { if (pane === 'draft' && obOpenish(o) && !o.sentText) { draft = null; choice = null; pane = 'contract'; } closePane(); repaint(); } })));
    page.classList.toggle('is-draft', pane === 'draft');
    page.removeAttribute('contenteditable');
    if (pane === 'draft' && draft && o.sentText) {
      /* sent: what went, as edited, signed */
      page.replaceChildren(...obSentBlocks(o, draft)); scroll.scrollTop = 0; return;
    }
    if (pane === 'draft' && draft) {
      /* the draft is the user's to change before it goes: type straight into it */
      page.replaceChildren(...draft.blocks());
      if (obOpenish(o)) { page.setAttribute('contenteditable', 'true'); page.setAttribute('spellcheck', 'true'); }
      scroll.scrollTop = 0; return;
    }
    if (pane === 'evidence' && evidence && typeof evidence === 'object' && !evidence.derived) { page.replaceChildren(...obEvDoc(o, evidence)); scroll.scrollTop = 0; return; }
    if (pane === 'evidence' && evidence) {
      if (typeof evidence === 'object') evidence = evidence.name;
      const m = o.met || {};
      if (o.sentText) { page.replaceChildren(...obSentBlocks(o, { kind: /\.msg$/.test(evidence) ? 'email' : 'letter' })); scroll.scrollTop = 0; return; }
      if (OB_EVIDENCE[o.id]) { page.replaceChildren(...OB_EVIDENCE[o.id]()); scroll.scrollTop = 0; return; }
      page.replaceChildren(h('h1', { class: 'doc-h1' }, evidence.replace(/\.(pdf|msg|docx|xlsx|zip|pptx)$/, '')),
        h('p', { class: 'doc-meta rqp-meta-line' }, `Kept on ${o.id} · added by ${m.by || 'Clavia'} on ${obDate(m.at || obToday(), true)}`),
        ...(m.note ? [h('p', { class: 'doc-p' }, m.note)] : []),
        h('p', { class: 'doc-p ob-faint' }, `This file is the record that “${o.title}” was met.`));
      scroll.scrollTop = 0; return;
    }
    /* the whole signed contract; every passage an obligation was read from is marked: this one in front, the others a click away */
    page.replaceChildren(
      h('h1', { class: 'doc-h1' }, dc.short),
      h('p', { class: 'doc-meta rqp-meta-line' }, `Lumen Analytics Ltd and ${dc.party} · signed ${dc.signed}`),
      ...obFullDoc(dc).map(b => {
        if (b.t === 'h2') return h('h2', { class: 'doc-h2' }, b.v);
        const c = b.c, here = docAt.clause === c.no, mine = !here && obSources(o).some(x => x.contract === dc.id && x.clause === c.no),
          other = !here && !mine && c.obs.filter(id => id !== o.id).map(obFind).filter(Boolean)[0];
        return h('p', { class: 'doc-p ob-cl' + (here ? ' ob-hit' : mine ? ' ob-hit-mine' : other ? ' ob-hit-alt' : ''), onclick: mine ? () => showContract({ contract: dc.id, clause: c.no }) : other ? () => obOpen(other.id) : null, 'data-tip': other ? `${other.id} · ${other.title}` : null },
          /[.]/.test(c.no) || /^Sch/.test(c.no) ? h('b', { class: 'ob-cl-n' }, `${obNoText(c.no)}${/^Sch/.test(c.no) ? '' : ''} ${c.head}. `) : null, c.text);
      }),
      h('div', { class: 'ob-sigs' },
        h('div', {}, h('span', { class: 'ob-sigs-l' }, 'Signed for Lumen Analytics Ltd'), h('span', { class: 'ob-sigs-n' }, 'Roger Bennett'), h('span', {}, 'General Counsel'), h('span', { class: 'ob-sigs-d' }, obLong(dcSigned))),
        h('div', {}, h('span', { class: 'ob-sigs-l' }, `Signed for ${dc.party}`), h('span', { class: 'ob-sigs-n' }, (OB_SIGS[dc.id] || ', ').split(', ')[0]), h('span', {}, (OB_SIGS[dc.id] || ', ').split(', ').slice(1).join(', ')), h('span', { class: 'ob-sigs-d' }, obLong(dcSigned)))));
  };

  const left = h('div', { class: 'rqp-left' }, leftIn);
  const grid = h('div', { class: 'rqp ob-rqp' + (pane === 'draft' ? '' : ' is-doc-hidden') }, left, right);
  paintLeft(); paintRight();
  /* Intake's host: the left page and the contract each scroll on their own, and the bars stay put */
  return h('div', { class: 'rqp-host ob-page' }, grid);
}

/* ── V2: the next step, prepared ──────────────────────────────── */
/* what resolving means for this obligation, and the draft it needs */
function obPlan(o) {
  const letter = (kind) => obLetter(o, kind);
  const email = (kind) => obEmail(o, kind);
  if (o.act === 'renewal') return { kind: 'renewal', draftNow: null, letter, email };
  if (o.act === 'deliver') return { kind: 'deliver', draftNow: () => o.deliver?.letter ? letter(o.deliver.letter) : email('deliver'), letter, email };
  if (o.act === 'chase') return { kind: 'chase', draftNow: () => email('chase'), email };
  if (o.act === 'pay') return { kind: 'pay', draftNow: null };
  if (o.act === 'ongoing') return { kind: 'ongoing', draftNow: null };
  if (o.act === 'manual') return { kind: 'manual', draftNow: null };
  return { kind: 'event', draftNow: null };
}

function obNext(o, ctx) {
  const ct = obContract(o.contract), plan = obPlan(o);
  const card = (cls, ...kids) => h('section', { class: 'ob-next ' + cls }, ...kids);
  const head = (label, sub, end) => h('div', { class: 'ob-next-h' }, h('span', { class: 'ob-next-q' }, quillEl('static', { cls: 'ob-next-qi' })),
    h('span', { class: 'ob-next-ht' }, h('b', {}, label), sub ? h('span', { class: 'ob-next-sub' }, sub) : null), end || null);
  const btn = (label, run, primary) => h('button', { class: 'btn' + (primary ? ' btn--primary' : ''), type: 'button', onclick: run }, label);
  const link = (label, run) => h('button', { class: 'ob-next-link', type: 'button', onclick: run }, label);
  const chip = (name, open) => h(open ? 'button' : 'span', { class: 'ob-chip', type: open ? 'button' : null, 'data-tip': open ? 'Open' : null, onclick: open ? () => ctx.openEvidence(name) : null },
    h('span', { class: 'ob-chip-ic', html: OB_IC('<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/>', 13) }), name);
  const back = () => link('Back', () => { ctx.setChoice(null); ctx.closeDraft(); ctx.repaint(); });

  /* done: what proves it, and a way back, in the card's own header */
  if (o.status === 'met') {
    const m = o.met || {};
    return card('is-done', h('div', { class: 'ob-next-h' }, h('span', { class: 'ob-next-ok', html: MX_DONE }),
        h('span', { class: 'ob-next-ht' }, h('b', {}, o.decision || 'Met'), h('span', { class: 'ob-next-sub' }, `${m.by === USER.name ? 'You' : m.by || 'Someone'} · ${obDate(m.at || obToday(), true)}`)),
        link('Reopen', () => obReopen(o, ctx.repaint))),
      m.note ? h('p', { class: 'ob-next-p' }, m.note) : null,
      m.evidence ? h('div', { class: 'ob-next-files' }, chip(m.evidence, true)) : null,
      o.nextId && obFind(o.nextId) ? h('p', { class: 'ob-next-p ob-faint' }, 'Next one: ', h('button', { class: 'ob-link', type: 'button', onclick: () => obOpen(o.nextId) }, `${o.nextId}, due ${obDate(obFind(o.nextId).due, true)}`)) : null);
  }
  if (o.status === 'waived') {
    const w = o.waived || {};
    return card('is-done', h('div', { class: 'ob-next-h' }, h('span', { class: 'ob-next-ok is-waived', html: MX_CANCEL }),
        h('span', { class: 'ob-next-ht' }, h('b', {}, 'Waived'), h('span', { class: 'ob-next-sub' }, `${w.by === USER.name ? 'You' : w.by || 'Someone'} · ${obDate(w.at || obToday(), true)}`)),
        link('Reopen', () => obReopen(o, ctx.repaint))),
      w.reason ? h('p', { class: 'ob-next-p' }, w.reason) : null);
  }
  const waive = link('Waive…', () => obWaive(o, ctx.repaint));
  const send = (d, opts) => obSend(o, d, opts, ctx.repaint, ctx.draftEl());

  if (o.posting) {
    const ref = h('input', { class: 'ob-f-in', type: 'text', placeholder: /hand/.test(ct.notice.method) ? 'Who received it, e.g. reception, Fernhill Estates' : 'Recorded delivery reference, e.g. RD 4471 9902 GB' });
    const msg = h('p', { class: 'ob-f-msg', hidden: true }, 'Add the reference, so the record shows how it was served.');
    return card('', head('Signed copy to serve', `By ${obDate(o.due, true)}`),
      h('p', { class: 'ob-next-p' }, `${o.sent?.to ? `Sent by email to ${o.sent.to} on ${obDate(o.sent.at, true)}. ` : 'Signed. '}${obRef(ct.notice.clause).replace(/^./, c => c.toUpperCase())} also needs it ${ct.notice.method.replace(/^by email and /, '')}. Serve the signed copy, then record it here.`),
      h('div', { class: 'ob-f ob-f-tight' }, h('span', { class: 'ob-f-l' }, /hand/.test(ct.notice.method) ? 'Served on' : 'Posting reference'), ref), msg,
      h('div', { class: 'ob-next-go' }, btn('Mark as Served', () => {
        if (!ref.value.trim()) { msg.hidden = false; ref.focus(); return; }
        const r = ref.value.trim(), file = o.posting.file; delete o.posting;
        obSetMet(o, { evidence: file, note: `Signed by ${USER.name}; ${o.sent?.to ? `sent by email to ${o.sent.to} and ` : ''}served ${/hand/.test(ct.notice.method) ? 'by hand' : 'by recorded delivery'} (${r}) on ${obDate(obToday(), true)}.`, log: `recorded service: ${r}`, noRoll: true }, ctx.repaint);
      }, true)));
  }
  if (plan.kind === 'renewal') {
    const lease = o.letter === 'break';
    const choice = ctx.getChoice();
    if (choice === 'notice') {
      const d = plan.letter(o.letter);
      return card('', head(lease ? 'Break notice ready' : 'Notice ready', `Must arrive by ${obDate(o.due, true)}. Edit the letter beside this before it goes.`),
        obChecks(o, d),
        h('div', { class: 'ob-next-go' }, btn(lease ? 'Serve Notice' : 'Send Notice', () => { ctx.setChoice(null); send(d, { decision: lease ? 'Lease break notice served' : 'Not renewing' }); }, true), back()));
    }
    if (choice === 'renew') {
      return card('', head(lease ? 'Stay in the lease' : 'Renew as it is'),
        h('p', { class: 'ob-next-p' }, lease ? `We stay until ${obLong(o.renewTo)} at £410,000 a year, with the rent review in 2027. The break right is used up.`
          : `The agreement renews on 1 April 2027 until ${obLong(o.renewTo)}, at £186,000 plus CPI at most (clause 4.1). Nothing needs to be sent.`),
        h('div', { class: 'ob-next-go' }, btn(lease ? 'Confirm We Stay' : 'Confirm Renewal', () => {
          const was = structuredClone(o);
          o.decision = lease ? 'Staying in the lease' : 'Renewing';
          obSetMet(o, { log: lease ? 'decided to stay in the lease' : 'decided to renew', note: lease ? `Decided to stay until ${obLong(o.renewTo)}.` : `Renews on 1 April 2027 until ${obLong(o.renewTo)}.`, noRoll: true }, null, true);
          let next = null; if (!lease) { next = obRoll(o); if (o.nextDue) next.due = o.nextDue; }
          save(); ctx.setChoice(null); ctx.repaint();
          pbToast(lease ? 'Decision recorded: staying in the lease' : `Renewal confirmed. Next notice date: ${obDate(next.due, true)}`, { label: 'Undo', run: () => obUndo(o, was, next, ctx.repaint) });
        }, true), back()));
    }
    if (choice === 'talk') {
      const d = plan.email('renegotiate');
      return card('', head('Ask for better terms', `Before ${obDate(o.due, true)}`),
        h('p', { class: 'ob-next-p' }, `Clavia drafted an email to ${ct.cp} asking for renewal terms. Edit it beside this before it goes. The notice date still applies: if terms are not agreed in time, give notice and keep talking.`),
        h('div', { class: 'ob-next-go' }, btn('Send Email', () => { ctx.setChoice(null); send(d, { keepOpen: true, log: `asked ${ct.cp} for renewal terms`, toast: `Email sent to ${ct.cp}` }); }, true), back()));
    }
    const far = o.due && obDays(o.due) > 120;
    const asked = o.sent;
    return card('', head(`Decide by ${obDate(o.due, true)}`, asked ? `Terms asked for on ${obDate(asked.at, true)}` : null),
      h('p', { class: 'ob-next-p' }, asked ? `Waiting for ${ct.cp}’s proposal. The notice date still applies.`
        : lease ? 'Stay, or end the lease on 24 June 2027. Clavia has drafted the break notice so it can be served today.'
        : far ? 'Renew, ask for better terms, or give notice. The notice is drafted when you choose.'
        : 'Renew, ask for better terms, or give notice. Clavia has drafted the notice so it can go today.'),
      h('div', { class: 'ob-next-go' },
        btn(lease ? 'Break the Lease' : 'Do Not Renew', () => { ctx.setChoice('notice'); ctx.openDraft(plan.letter(o.letter)); ctx.repaint(); }, true),
        btn(lease ? 'Stay' : 'Renew', () => { ctx.setChoice('renew'); ctx.closeDraft(); ctx.repaint(); }),
        lease || asked ? null : btn('Renegotiate', () => { ctx.setChoice('talk'); ctx.openDraft(plan.email('renegotiate')); ctx.repaint(); }),
        waive));
  }
  if (plan.kind === 'deliver') {
    const d = plan.draftNow();
    const sent = o.sent, reviewing = ctx.getChoice() === 'review';
    const far = !sent && !reviewing && o.due && obDays(o.due) > 14;
    if (far) return card('', head(`Due ${obDate(o.due, true)}`, o.deliver?.what),
      h('p', { class: 'ob-next-p' }, `Clavia has drafted ${d.kind === 'letter' ? 'the letter' : 'the email'} to ${ct.notice.to.split(',')[0]}. Send it once the work is done.`),
      h('div', { class: 'ob-next-go' }, btn('Review & Send', () => { ctx.setChoice('review'); ctx.openDraft(d); ctx.repaint(); }), waive));
    return card('', head(sent ? 'Sent, waiting to close' : 'Ready for you', sent ? null : o.deliver?.what),
      h('p', { class: 'ob-next-p' }, sent ? `Sent ${obDate(sent.at, true)} to ${sent.to}. Mark it met once ${ct.cp} confirms.`
        : reviewing ? `Read and edit ${d.kind === 'letter' ? 'the letter' : 'the email'} beside this, then send it.`
        : `Clavia drafted ${d.kind === 'letter' ? 'the letter' : 'the email'} to ${ct.notice.to.split(',')[0]}, as ${obRef(o.clause || '')} requires${o.deliver?.attach ? ', with the file attached' : ''}.`),
      !sent && o.deliver?.attach ? h('div', { class: 'ob-next-files' }, chip(o.deliver.attach)) : null,
      h('div', { class: 'ob-next-go' },
        sent ? btn('Mark as Met', () => obSetMet(o, { evidence: d.file, note: `Sent to ${sent.to} on ${obDate(sent.at, true)}.` }, ctx.repaint), true)
          : reviewing ? btn('Send', () => { ctx.setChoice(null); send(d, {}); }, true)
          : btn('Review & Send', () => { ctx.setChoice('review'); ctx.openDraft(d); ctx.repaint(); }, true),
        reviewing ? back() : null,
        waive));
  }
  /* theirs and set off by an event, once the event has happened: it is something to chase */
  if (plan.kind === 'chase' || (plan.kind === 'event' && o.by === 'them' && o.due)) {
    if (ctx.getChoice() === 'received') return obReceiveStep(o, ctx, head, card, btn, link);
    const d = obEmail(o, 'chase');
    const chased = o.sent, reviewing = ctx.getChoice() === 'review';
    return card('', head(`Waiting on ${ct.cp}`, chased ? `Reminder sent ${obDate(chased.at, true)}` : (o.due ? `Due ${obDate(o.due, true)}` : null)),
      h('p', { class: 'ob-next-p' }, chased ? 'When it arrives, mark it received and add the file as the record.'
        : reviewing ? 'Read and edit the reminder beside this, then send it.'
        : `Clavia drafted a reminder that quotes ${obRef(o.clause)}. Or, if it has arrived, mark it received.`),
      h('div', { class: 'ob-next-go' },
        chased ? null : reviewing ? btn('Send Reminder', () => { ctx.setChoice(null); send(d, { keepOpen: true, log: `reminded ${ct.cp}`, toast: `Reminder sent to ${ct.cp}` }); }, true)
          : btn('Review Reminder', () => { ctx.setChoice('review'); ctx.openDraft(d); ctx.repaint(); }, true),
        reviewing ? back() : btn('Mark as Received', () => { ctx.setChoice('received'); ctx.repaint(); }, !!chased),
        waive));
  }
  if (plan.kind === 'pay') {
    /* the payment reference is typed by the person who paid; Clavia never makes one up */
    if (ctx.getChoice() === 'paid') {
      const ref = h('input', { class: 'ob-f-in', type: 'text', placeholder: 'Payment reference, e.g. BACS 0112-4471' });
      const msg = h('p', { class: 'ob-f-msg', hidden: true }, 'Add the reference from the payment run or the bank.');
      const saveRef = () => { if (!ref.value.trim()) { msg.hidden = false; ref.focus(); return; } ctx.setChoice(null); obPaid(o, ref.value.trim(), ctx.repaint); };
      ref.onkeydown = (e) => { if (e.key === 'Enter') saveRef(); };
      setTimeout(() => ref.focus(), 30);
      return card('', head(`${o.amount} due ${obDate(o.due, true)}`, 'Mark as paid'),
        h('div', { class: 'ob-f ob-f-tight' }, h('span', { class: 'ob-f-l' }, 'Payment reference'), ref), msg,
        h('div', { class: 'ob-next-go' }, btn('Save', saveRef, true), link('Cancel', () => { ctx.setChoice(null); ctx.repaint(); })));
    }
    return card('', head(`${o.amount} due ${obDate(o.due, true)}`, o.status === 'progress' ? 'In the payment run' : null),
      h('p', { class: 'ob-next-p' }, `${o.owner || 'Finance'} pays this. Mark it paid with the payment reference, or remind ${o.owner ? o.owner.split(' ')[0] : 'Finance'}.`),
      h('div', { class: 'ob-next-go' },
        btn('Mark as Paid', () => { ctx.setChoice('paid'); ctx.repaint(); }, true),
        o.owner && o.owner !== USER.name ? btn(`Remind ${obIsTeam(o.owner) ? 'the ' + o.owner : o.owner.split(' ')[0]}`, () => { obLog(o, USER.name, `reminded ${o.owner} in Clavia`); ctx.repaint(); pbToast(`Reminder sent to ${o.owner}`); }) : null,
        waive));
  }
  if (plan.kind === 'manual') {
    return card('', head(o.due ? `Due ${obDate(o.due, true)}` : 'No date set'),
      h('p', { class: 'ob-next-p' }, o.clause ? `Added by hand from ${obRef(o.clause)}. Mark it met when it is done.` : 'Added by hand, so there is no clause to work from. Mark it met when it is done.'),
      h('div', { class: 'ob-next-go' }, btn('Mark as Met', () => obSetMet(o, null, ctx.repaint), true), waive));
  }
  if (plan.kind === 'ongoing') {
    const last = (obData().log[o.id] || []).filter(x => /confirmed/.test(x[2])).pop();
    return card('', head('Nothing due', o.when),
      h('p', { class: 'ob-next-p' }, last ? `${last[1] === USER.name ? 'You' : last[1]} confirmed it is kept on ${obDate(last[0], true)}. Next check in 90 days.`
        : 'This runs in the background. Confirm each quarter that nobody has broken it.'),
      h('div', { class: 'ob-next-go' },
        btn('Confirm Still Kept', () => { obLog(o, USER.name, 'confirmed this is still kept'); ctx.repaint(); pbToast('Confirmed. Clavia asks again in 90 days'); }, true)));
  }
  /* set off by an event: nothing to do until it happens; then the clock runs and the card says so */
  if (o.due && o.clockAt) {
    const d = o.letter ? obLetter(o, o.letter) : null, reviewing = d && ctx.getChoice() === 'review';
    const msg = h('p', { class: 'ob-f-msg', hidden: true }, 'Fill in the parts in brackets before sending.');
    return card('', head('Clock started', `Due ${obDate(o.due, true)}`),
      h('p', { class: 'ob-next-p' }, !d ? `Started ${obDate(o.clockAt, true)}. Mark it met when it is done.`
        : reviewing ? 'Fill in the parts in brackets in the letter beside this, then send it.'
        : `Started ${obDate(o.clockAt, true)}. Clavia has drafted ${d.title} to ${ct.notice.to.split(',')[0]}; add the facts and send it before the deadline.`),
      msg,
      h('div', { class: 'ob-next-go' }, !d ? btn('Mark as Met', () => obSetMet(o, null, ctx.repaint), true)
          : reviewing ? btn('Send', () => { const el = ctx.draftEl(); if (el && /\[[^\]]+\]/.test(el.textContent)) { msg.hidden = false; return; } ctx.setChoice(null); send(d, {}); }, true)
          : btn('Review & Send', () => { ctx.setChoice('review'); ctx.openDraft(d); ctx.repaint(); }, true),
        reviewing ? back() : null,
        link('Stop the Clock', () => { const was = structuredClone(o); o.due = null; delete o.clockAt; o.status = 'open'; obLog(o, USER.name, 'stopped the clock'); save(); ctx.repaint();
          pbToast('Clock stopped', { label: 'Undo', run: () => obUndo(o, was, null, ctx.repaint) }); })));
  }
  const hrs = /(\d+) hours/.exec(o.when || ''), days = /(\d+) days/.exec(o.when || '');
  return card('', head('Starts when it happens', o.when),
    h('p', { class: 'ob-next-p' }, `Nothing is due now. If it happens, start the clock here: Clavia sets the date${hrs ? ` (${hrs[1]} hours)` : days ? ` (${days[1]} days)` : ''} and tells ${!o.owner ? 'the owner' : obIsTeam(o.owner) ? 'the ' + o.owner : o.owner}.`),
    h('div', { class: 'ob-next-go' }, btn('Start the Clock', () => {
      const was = structuredClone(o);
      o.due = obAdd(obToday(), hrs ? Math.ceil(+hrs[1] / 24) : days ? +days[1] : 1); o.status = 'progress'; o.clockAt = obToday();
      obLog(o, USER.name, `started the clock: due ${obDate(o.due, true)}`); save(); ctx.repaint();
      pbToast(`Clock started. Due ${obDate(o.due, true)}`, { label: 'Undo', run: () => obUndo(o, was, null, ctx.repaint) });
    }, true)));
}

/* the notice clause, checked: what it asks for and what the draft does */
function obChecks(o, d) {
  const ct = obContract(o.contract), n = ct.notice;
  const ok = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.3 2.8 2.8 6.2-6.6"/></svg>';
  const rows = [
    [`Signed by ${USER.name} when you send`, obRef(n.clause)],
    [`Sent ${n.method}`, obRef(n.clause)],
    [`To ${n.to}, ${n.address}`, obRef(n.clause)],
    [`Arrives by ${obLong(o.due)}`, obRef(o.clause)],
  ];
  return h('ul', { class: 'ob-checks' }, ...rows.map(([t, w]) => h('li', {}, h('span', { class: 'ob-check-ic', html: ok }), h('span', { class: 'ob-check-t' }, t), h('span', { class: 'ob-check-w' }, w))));
}

/* sending: a demo action; it leaves a record and the file as evidence */
function obSend(o, d, opts, after, edited) {
  const ct = obContract(o.contract), was = structuredClone(o);
  const to = ct.notice.email && !/not valid/.test(ct.notice.method) ? ct.notice.email : ct.notice.address;
  /* what actually went: the page as edited, else the draft as written */
  const src = edited || h('div', {}, ...d.blocks());
  o.sentText = [...src.children].map(el => el.textContent).filter(t => t && t.trim()).join('\n').slice(0, 6000);
  o.sentHtml = src.innerHTML.replace(/\s(contenteditable|spellcheck)="[^"]*"/g, '').slice(0, 20000);
  o.sentKind = d.kind;
  if (opts.keepOpen) {
    o.status = 'progress'; o.sent = { at: obToday(), to };
    obLog(o, USER.name, opts.log || `sent ${d.title} to ${to}`); save(); after?.();
    pbToast(opts.toast || `Sent to ${ct.cp}`, { label: 'Undo', run: () => obUndo(o, was, null, after) });
    return;
  }
  if (opts.decision) o.decision = opts.decision;
  /* a notice that ends the agreement starts what the ending sets off: return of data gets its date */
  let started = null;
  if (o.letter === 'non-renewal') {
    started = obAll().find(x => x.contract === o.contract && x.act === 'event' && !x.due);
    if (started) { started.due = '2027-04-30'; started.when = null; started.clockAt = obToday(); obLog(started, null, `set the date: the agreement ends on 31 March 2027 after ${o.id}`); }
  }
  const Title = d.title[0].toUpperCase() + d.title.slice(1);
  const post = d.kind === 'letter' && /recorded delivery|by hand|post/.test(ct.notice.method);
  if (post) {
    /* the clause also asks for the signed copy by post or by hand: that is the step left (review round 3) */
    o.status = 'progress'; o.sent = { at: obToday(), to: ct.notice.email && !/not valid/.test(ct.notice.method) ? ct.notice.email : null }; o.posting = { file: d.file };
    obLog(o, USER.name, ct.notice.email && !/not valid/.test(ct.notice.method) ? `signed ${d.title} and sent it by email to ${ct.notice.email}` : `signed ${d.title}`);
  } else obSetMet(o, { evidence: d.file, note: `${Title}, ${d.kind === 'letter' ? `signed by ${USER.name} and ` : ''}sent by email to ${to} on ${obDate(obToday(), true)}.`,
    log: `sent ${d.title} to ${to}`, noRoll: !!o.letter }, after, true);
  save(); after?.();
  const what = d.kind === 'letter' ? (/notice/i.test(d.title) ? 'Notice' : 'Letter') : 'Email';
  pbToast(`${what} ${/served/.test(opts.decision || '') ? 'served on' : 'sent to'} ${ct.cp}`, { label: 'Undo', run: () => { if (started) { started.due = null; delete started.clockAt; started.when = 'Within 30 days after the agreement ends'; obData().log[started.id] = (obData().log[started.id] || []).filter(r => !r[2].endsWith(`after ${o.id}`)); } obUndo(o, was, null, after); } });
}
/* received from them: the file is the record */
function obReceived(o, file, on, after) {
  const ct = obContract(o.contract);
  obSetMet(o, { evidence: file || null, log: `marked this received from ${ct.cp}${file ? `, with ${file}` : ''}`, note: `Received from ${ct.cp} on ${obLong(on)}.` }, after);
}
/* the step to record what arrived: the file (optional), the date it came */
function obReceiveStep(o, ctx, head, card, btn, link) {
  let file = null;
  const pick = h('input', { type: 'file', class: 'ob-file-in', onchange: () => { file = pick.files[0]?.name || null; paintFile(); } });
  const fileBtn = h('button', { class: 'ob-f-in ob-f-pick', type: 'button', onclick: () => pick.click() });
  const paintFile = () => fileBtn.replaceChildren(h('span', { class: 'ob-f-pick-v' }, file ? h('span', { class: 'ob-chip-ic', html: OB_IC('<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/>', 13) }) : null,
    file || h('span', { class: 'ob-faint' }, 'Add the file they sent')));
  paintFile();
  const on = h('input', { class: 'ob-f-in', type: 'date', value: obToday(), max: obToday() });
  return card('', head('Mark as received', obContract(o.contract).cp),
    h('div', { class: 'ob-f-grid ob-f-grid--2' }, h('div', { class: 'ob-f ob-f-tight' }, h('span', { class: 'ob-f-l' }, 'File'), fileBtn, pick),
      h('div', { class: 'ob-f ob-f-tight' }, h('span', { class: 'ob-f-l' }, 'Received on'), on)),
    h('div', { class: 'ob-next-go' }, btn('Save', () => { ctx.setChoice(null); obReceived(o, file, on.value || obToday(), ctx.repaint); }, true),
      link('Cancel', () => { ctx.setChoice(null); ctx.repaint(); })));
}
function obPaid(o, ref, after) {
  obSetMet(o, { evidence: null, note: `Paid by ${o.owner || 'Finance'}, reference ${ref}.`, log: `marked this paid, reference ${ref}` }, after);
}

/* ── drafts: the letter or email the next step needs ───────────── */
/* the parts a person must fill in, marked so they are seen */
const obPh = (p) => p.split(/(\[[^\]]+\])/).filter(Boolean).map(x => /^\[.*\]$/.test(x) ? h('span', { class: 'ob-ph' }, x) : x);
const obSignedLong = (ct) => { const d = new Date(ct.signed + ' 12:00'); return isNaN(d) ? ct.signed : obLong(obIso(d)); };
/* what went, as it went: the text as edited, and the signature for a letter */
function obSentBlocks(o, d) {
  const m = o.met || {}, on = obLong(m.at || o.sent?.at || obToday());
  const body = o.sentHtml ? h('div', { class: 'ob-sent', html: o.sentHtml }) : h('div', { class: 'ob-sent' }, ...(o.sentText || '').split('\n').map(l => h('p', { class: 'doc-p' }, l)));
  /* a letter carries its e-signature on the signature line */
  const line = body.querySelector('.ob-sig-line');
  if ((o.sentKind || d.kind) === 'letter') { if (line) line.replaceWith(h('span', { class: 'ob-esig' }, `Signed electronically, ${on}`)); else body.append(h('p', { class: 'doc-p ob-esig' }, `Signed electronically by ${USER.name}, ${on}`)); }
  return [h('p', { class: 'ob-sent-meta' }, `Sent ${on}${o.sent?.to ? ` to ${o.sent.to}` : ''}`), body];
}
/* seeded evidence, so the proof is a real page */
const OB_EVIDENCE = {
  'OB-2212': () => [h('h1', { class: 'doc-h1' }, '2027 fees and service levels'),
    h('p', { class: 'doc-meta rqp-meta-line' }, 'Lumen Analytics Ltd to Arden Logistics Ltd · sent 28 October 2026'),
    h('p', { class: 'doc-p' }, 'Under clause 3.2 of our Master Subscription Agreement dated 2 December 2025, these are the fees and service levels from 2 December 2026.'),
    h('p', { class: 'doc-p' }, h('b', {}, 'Annual fee: '), '£152,440 (£148,000 plus 3%), invoiced annually in advance.'),
    h('p', { class: 'doc-p' }, h('b', {}, 'Availability: '), '99.9% each calendar month, measured as in Schedule 2. Service credits up to 10% of the monthly fee.'),
    h('p', { class: 'doc-p' }, h('b', {}, 'Support: '), 'Priority 1 response within 1 hour, 24 hours a day; Priority 2 within 4 business hours.'),
    h('p', { class: 'doc-p' }, 'Nothing else in the Agreement changes.'),
    h('p', { class: 'doc-p' }, 'Grace Coleman', h('br'), 'Senior Counsel, Lumen Analytics Ltd')],
};
function obLetter(o, kind) {
  const ct = obContract(o.contract), n = ct.notice, today = obLong(obToday());
  const T = {
    'non-renewal': ['Notice of non-renewal', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under ${obRef(o.clause)} of the Agreement, we give you notice that Lumen Analytics Ltd will not renew the Agreement at the end of the current term. The Agreement will therefore end on ${obLong(o.endsOn || obAdd(o.due, 90))}.`,
       obDocKind(ct) === 'supplier' ? `Please return all Customer Data in a commonly used format within thirty days after that date, then delete it and confirm the deletion in writing.`
         : `We will keep your Customer Data available for export for thirty days after that date, and then delete it.`,
       `Please acknowledge receipt of this notice.`]],
    'breach': ['Notice of a personal data breach', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under ${obRef(o.clause)} of the Addendum, we notify you of a personal data breach affecting Customer Personal Data.`,
       `What happened: [describe the breach]. When we became aware of it: [date and time]. Data subjects and records affected: [categories and approximate numbers].`,
       `Likely consequences: [assessment]. Measures taken or proposed: [containment and mitigation].`,
       `Your contact for this breach is Meera Nair, Head of IT Security, security@lumenanalytics.com.`]],
    'deletion': ['Confirmation of deletion', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under ${obRef(o.clause)} of the Addendum, we confirm that Lumen Analytics Ltd has deleted all Customer Personal Data it processed for you, including copies held by our subprocessors.`,
       `Backups that contained the data are deleted on their normal cycle and are not accessed in the meantime.`]],
    'break': ['Notice to end the lease on the Break Date', `Lease of the third and fourth floors, 40 Gracechurch Street, dated ${ct.signed}`,
      [`Under clause 8.2 of the Lease, Lumen Analytics Ltd gives you notice to end the Lease on 24 June 2027 (the Break Date).`,
       `We will pay the rent due up to the Break Date and give vacant possession on that date.`,
       `This notice is served by hand and by recorded delivery to your registered office, as clause 14 requires.`]],
    'price': ['Notice of price increase', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under clause 4.3 of the Agreement, we give you notice that the fees will increase by three per cent (3%) from the renewal date of 1 March 2027.`,
       `The annual fee from that date will be £432,600. Nothing else in the Agreement changes.`]],
    'subprocessor': ['Notice of a new subprocessor', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under clause 5.2 of the Addendum, we give you notice that from 1 January 2027 we will use Kestrel Analytics Ltd, London, as a subprocessor to run usage analytics for the Platform.`,
       `Kestrel will process account and usage data only, in the United Kingdom, under terms no less protective than the Addendum. Its details are attached.`,
       `You may object on reasonable data protection grounds within thirty days of this notice.`]],
    'destroy': ['Confirmation of destruction', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under clause 7 of the Agreement, we confirm that Lumen Analytics Ltd has destroyed all Confidential Information it received from Northwind Ltd, including copies held by our advisers.`,
       `We have kept no copies, other than in automatic backups that are deleted on their normal schedule and are not accessed.`]],
    'object': ['Objection to proposed price increase', `${ct.short} dated ${obSignedLong(ct)}`,
      [`We refer to your notice of 15 November 2026 proposing a seven per cent (7%) increase to the annual fee.`,
       `Under clause 5.4 of the Agreement, Lumen Analytics Ltd objects to the increase. We would like to discuss it in good faith, as the clause provides, and suggest a call in the week of 7 December.`]],
    'incident': ['Notice of a security incident', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under ${obRef(o.clause)} of the Agreement, we notify you of a security incident that may affect your data.`,
       `What happened: [describe the incident]. When we became aware of it: [date and time]. Data affected: [categories of data and number of records, if known].`,
       `What we have done: [containment and next steps]. We will update you within 24 hours, or sooner if we learn more.`,
       `Your contact for this incident is Meera Nair, Head of IT Security, security@lumenanalytics.com.`]],
    'accept': ['Acceptance of milestone 2', `${ct.short} dated ${obSignedLong(ct)}`,
      [`Under clause 5.1 of the Statement of Work, Lumen Analytics Ltd accepts milestone 2 (historical data migration), delivered on 20 November 2026.`,
       `Our test results are attached. Please invoice the milestone fee of £64,000 under the payment terms of the Statement of Work.`]],
  }[kind];
  const [title, re, paras] = T;
  return { kind: 'letter', tab: kind === 'break' ? 'Break notice' : 'Draft letter', title: title.toLowerCase().replace(/^notice/, 'the notice').replace(/^confirmation/, 'the confirmation').replace(/^objection/, 'the objection').replace(/^acceptance/, 'the acceptance'),
    file: `${title} – ${ct.cp} – signed.pdf`,
    blocks: () => [
      h('p', { class: 'doc-meta ob-lh' }, 'Lumen Analytics Ltd · 40 Gracechurch Street, London EC3V 0BT'),
      h('p', { class: 'doc-p' }, today),
      h('p', { class: 'doc-p ob-addr' }, ...[n.to, n.address, n.email && !/not valid/.test(n.method) ? n.email : null].filter(Boolean).flatMap((l, i) => i ? [h('br'), l] : [l])),
      h('p', { class: 'doc-p' }, h('b', {}, `${title}: ${re}`)),
      ...paras.map(p => h('p', { class: 'doc-p' }, ...obPh(p))),
      h('p', { class: 'doc-p' }, 'Yours faithfully,'),
      h('p', { class: 'doc-p ob-sig' }, h('span', { class: 'ob-sig-line' }), h('br'), USER.name, h('br'), 'General Counsel, for and on behalf of Lumen Analytics Ltd')] };
}
function obEmail(o, kind) {
  const ct = obContract(o.contract), n = ct.notice, c = obClause(o);
  /* the subject names the clause, the way a lawyer would file it */
  const subj = kind === 'chase' ? `${c ? `${c.head}, ${obRef(c.no)}` : o.title}: reminder`
    : kind === 'renegotiate' ? `${ct.short}: terms for renewal` : o.deliver?.what || o.title;
  const paras = kind === 'chase' ? [
      `Under ${obRef(o.clause)} of our ${ct.short} dated ${obSignedLong(ct)}: “${c?.text}”`,
      o.due && obDays(o.due) < 0 ? `This was due on ${obLong(o.due)} and we have not received it yet. Please send it by ${obLong(obAdd(obToday(), 5))}.`
        : `Please send it by ${o.due ? obLong(o.due) : obLong(obAdd(obToday(), 10))}.`,
      'Thank you.']
    : kind === 'renegotiate' ? [
      `Our ${ct.short} renews unless notice is given by ${obLong(o.due)}.`,
      'Before we decide, we would like your proposal for the next term: the fee, any change to the service levels, and a renewal period of twelve months with a sixty-day notice window.',
      `Could you send it by ${obLong(obAdd(obToday(), 14))}, so we have time to review it before the notice date?`]
    : [
      `As ${obRef(o.clause)} of our ${ct.short} dated ${obSignedLong(ct)} requires, please find attached our ${o.deliver?.what?.replace(/^./, (x) => x.toLowerCase()) || 'document'}.`,
      'Please let us know if you need anything else.'];
  const to = n.email || n.address;
  return { kind: 'email', tab: kind === 'chase' ? 'Reminder' : 'Draft email', title: kind === 'chase' ? 'a reminder' : kind === 'renegotiate' ? 'a request for renewal terms' : `the ${(o.deliver?.what || 'document').replace(/^./, (x) => x.toLowerCase())}`,
    file: `${subj}.msg`,
    blocks: () => [
      h('div', { class: 'ob-mail-h', contenteditable: 'false' },
        h('div', {}, h('span', {}, 'To'), to),
        h('div', {}, h('span', {}, 'From'), 'roger.bennett@lumenanalytics.com'),
        h('div', {}, h('span', {}, 'Subject'), subj)),
      ...(kind === 'deliver' && o.deliver?.attach ? [h('p', { class: 'doc-p ob-mail-att', contenteditable: 'false' }, h('span', { class: 'ob-chip' }, o.deliver.attach))] : []),
      h('p', { class: 'doc-p' }, 'Hello,'),
      ...paras.map(p => h('p', { class: 'doc-p' }, p)),
      h('p', { class: 'doc-p' }, USER.name, h('br'), 'General Counsel, Lumen Analytics Ltd')] };
}

/* V on an Obligations page switches between V1 (track) and V2 (resolve) */
addEventListener('keydown', (e) => {
  if (state?.view !== 'obligations' || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== 'v') return;
  if (e.target.closest?.('input, textarea, select, [contenteditable="true"]') || document.querySelector('.pb-dim, .mx-ap')) return;
  state.obV = obV() === 2 ? 1 : 2; save(); go('obligations');
  pbToast(obV() === 2 ? 'Version 2: track and resolve' : 'Version 1: track');
});
