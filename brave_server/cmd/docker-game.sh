#!/bin/bash

game_name="$1"
workdir=$(pwd)
scriptdir=$(dirname $(greadlink -f "$0"))
appdir=$(dirname "$scriptdir")

echo "编译项目..."
rm "${appdir}/dist" -rf
cd $appdir
npx tsc
node ./copy.js
cd $workdir

#
echo "复制配置文件..."
flag="_test"
if [[ $game_name == *$flag* ]]
then
    \cp "${scriptdir}/asset/app_dev.Dockerfile"   "${appdir}/Dockerfile"
else
    \cp "${scriptdir}/asset/app.Dockerfile"   "${appdir}/Dockerfile"
fi

\cp "${scriptdir}/asset/app.dockerignore" "${appdir}/.dockerignore"

#
docker_cmd=$(docker ps | grep ${game_name})
if [ -n "$docker_cmd" ] ; then
    echo "正在停止容器"
    docker stop ${game_name}
fi

#
docker_cmd=$(docker ps -a | grep ${game_name})
if [ -n "$docker_cmd" ] ; then
    echo "删除容器"
    docker rm ${game_name} -f
fi

docker_cmd=$(docker images | grep ${game_name})
if [ -n "$docker_cmd" ] ; then
    echo "删除镜像"
    docker rmi ${game_name}
fi

echo "开始打包游戏镜像......${game_name} "
docker build -t ${game_name}:latest "${appdir}" --build-arg game_name=${game_name}

echo "删除配置"
rm "${appdir}/Dockerfile" -f
rm "${appdir}/.dockerignore" -f





# echo "正在保存镜像"
# docker save --output "${scriptdir}/${game_name}.tar" "${game_name}:latest"

# flag="_test"
# if [[ $game_name == *$flag ]] 
# then
#     #测试服
#     echo "启动镜像 ${game_name} --env=development"
#     docker run --name ${game_name} --interactive --tty --publish 4000-4150:3000-3150 ${game_name}
# else
#     #正式服
#     echo "启动镜像 ${game_name} --env=production"
#     docker run --name ${game_name} --interactive --tty --publish 5000-5150:3000-3150 ${game_name}
# fi

