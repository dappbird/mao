#!/bin/bash

game_name="brave"
server="root@120.26.68.58"
workdir=$(pwd)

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
