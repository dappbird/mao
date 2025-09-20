ARG game_name
FROM node:14.17-alpine3.14
COPY ./package.json /${game_name}/package.json
WORKDIR /${game_name}
RUN echo "install npm" ; \
    npm config set registry https://registry.npm.taobao.org ; \
    npm i --production ; \
    npm cache clean --force
CMD [ "/bin/sh" ]
