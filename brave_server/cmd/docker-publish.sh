#!/bin/bash

game_name="$1"
server="$2"
workdir=$(pwd)
scriptdir=$(dirname $(greadlink -f "$0"))

if [ -f "${scriptdir}/${game_name}.tar" ] ; then
    echo "清除旧的镜像"
    rm "${sceriptdir}/${game_name}.tar" -f
fi

echo "正在保存镜像"
docker save --output "${scriptdir}/${game_name}.tar" "${game_name}:latest"

echo "上传镜像中..."
scp "${scriptdir}/${game_name}.tar" "${server}:/root/${game_name}.tar"

echo "删除本地镜像"
rm "${scriptdir}/${game_name}.tar" -f

tmp=$(ssh $server "docker ps | grep ${game_name}")
if [ -n "$tmp" ] ; then 
    echo "停止服务器容器"
    ssh $server "docker stop ${game_name}"
fi

tmp=$(ssh $server "docker ps -a | grep ${game_name}")
if [ -n "$tmp" ] ; then 
    echo "删除服务器容器"
    ssh $server "docker rm ${game_name}"
fi

tmp=$(ssh $server "docker images | grep ${game_name}")
if [ -n "$tmp" ] ; then 
    echo "删除服务器镜像"
    ssh $server "docker rmi ${game_name}"
fi

echo "正在载入镜像${game_name}"
ssh "${server}" "docker load --input /root/${game_name}.tar"

# echo "启动镜像 ${game_name} dev"
# ssh "${server}" " docker run --detach --name ${game_name} --publish 3000-3300:3000-3300 --restart=always -v /root/${game_name}/logs:/dist/logs:rw -d ${game_name}:latest"

flag="_test"
if [[ $game_name == *$flag ]] 
then
    #测试服
    echo "启动镜像 ${game_name} --env=development"
else
    #正式服
    echo "启动镜像 ${game_name} --env=production"
fi

ssh "${server}" " docker run --detach --name ${game_name} --publish 3000-3150:3000-3150 -v /root/${game_name}/logs:/dist/logs:rw -d ${game_name}:latest"

#ssh "${server}" " docker run --detach --name ${game_name} --publish 3000-3200:3000-3200 --restart=always -v /root/${game_name}/logs:/${game_name}/dist/logs:rw -d ${game_name}:latest"