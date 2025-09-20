ARG game_name
FROM ${game_name}-base:latest
COPY ./dist /${game_name}/dist
WORKDIR /${game_name}
CMD "npx" "pinus" "start" "--directory" "./dist" "--env" "development"
