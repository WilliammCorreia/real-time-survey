# TP2 Web Temps Réel - Sondages en direct

Lien du dépôt : https://github.com/WilliammCorreia/real-time-survey

## Lancer le projet

```bash
docker compose up --build -d
```

- Page participant : http://localhost:3000
- Page animateur : http://localhost:3000/animateur.html
- Serveur socket.io : http://localhost:4000

Token animateur de test : `animateur-2026`

Le token est lu dans la variable d'environnement `ANIMATOR_TOKEN`. Pour le changer, copier `.env.example` en `.env` et modifier la valeur. Sans `.env`, c'est `animateur-2026` qui est utilisé.

Les données sont en mémoire : elles sont perdues quand le serveur redémarre.

## Organisation

- `server/` : Express 5 + TypeScript + socket.io (port 4000)
- `client/` : petit serveur Express qui sert les pages HTML/JS (port 3000)

Socket.io est forcé en WebSocket (`transports: ["websocket"]`) des deux côtés, pour ne jamais passer par du long polling.

Il y a 3 salles : `Salle 1`, `Salle 2`, `Salle 3`.

## Événements socket.io

Les réponses aux acks sont de la forme `{ ok: true }` ou `{ ok: false, error: "raison" }`.

### Namespace `/` (participants)

Connexion avec `auth: { pseudo, sessionId }`. Le middleware refuse si le pseudo est vide ou déjà pris par un participant connecté. Le navigateur reçoit la raison dans `connect_error`.

| Événement | Sens | Données |
|---|---|---|
| `session` | serveur -> participant | `{ pseudo, rooms, room }` à la connexion, `room` est la salle où il était (ou `null`) |
| `room:join` | participant -> serveur | `room` (nom de la salle), ack `{ ok }` ou `{ ok: false, error }` |
| `room:presents` | serveur -> salle | `{ room, presents }` à chaque arrivée, départ ou déconnexion |
| `poll:state` | serveur -> participant ou salle | `{ poll, results, myVote, timeLeft }` ou `null` : à l'ouverture d'un sondage, et à l'arrivée dans une salle |
| `poll:vote` | participant -> serveur | `{ pollId, choice }`, ack `{ ok }` ou `{ ok: false, error }` |
| `poll:results` | serveur -> salle | `{ pollId, results }` après chaque vote accepté |
| `poll:closed` | serveur -> salle | `{ pollId, results }` avec les résultats finaux |
| `message` | serveur -> un participant | `{ text }`, message privé de l'animateur |

`poll` est un `Poll` (`{ id, room, question, choices, open }`), `results` un objet `{ "choix": nombre }`, `myVote` le choix du participant ou `null`, `timeLeft` le nombre de secondes restantes ou `null`.

Refus possibles d'un vote : sondage inconnu, sondage clos, choix inconnu, participant hors de la salle, vote déjà fait.

### Namespace `/animator` (animateur)

Connexion avec `auth: { token }`. Le middleware refuse si le token n'est pas celui de `ANIMATOR_TOKEN`.

| Événement | Sens | Données |
|---|---|---|
| `rooms:overview` | serveur -> animateurs | liste de `{ room, presents, voted, poll }` à chaque changement (arrivée, départ, vote, ouverture, clôture) |
| `poll:open` | animateur -> serveur | `{ room, question, choices, duration }` (`duration` en secondes ou `null`), ack `{ ok }` ou `{ ok: false, error }` |
| `poll:close` | animateur -> serveur | `room`, ack `{ ok }` ou `{ ok: false, error }` |
| `message:send` | animateur -> serveur | `{ pseudo, text }`, ack `{ ok }` ou `{ ok: false, error }` |

Refus possibles à l'ouverture : salle inconnue, question vide, moins de 2 ou plus de 4 choix, choix vide ou en double, durée invalide, sondage déjà ouvert dans la salle.

## Exigences

Faites : F1 à F10, B1, B2, B3, B4

- B1 : le client garde un `sessionId` pendant la coupure. A la reconnexion le serveur accepte le même pseudo avec le même `sessionId`, le remet dans sa salle et lui renvoie le sondage avec les résultats et son vote
- B2 : champ durée dans le formulaire, le serveur clôt le sondage avec un `setTimeout`, les participants voient le temps restant
- B3 : chaque carte de salle chez l'animateur affiche le nombre de présents et combien ont voté
- B4 : formulaire "Message à un participant", envoyé avec `io.to(socket.id)`

Pas faites : aucune
