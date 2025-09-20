#!/bin/bash

# 制作 docker 镜像以进行复用
# 省得每次打包都要再打一次每次都要的包
game_name="$1"
echo "开始制作基础 docker 镜像";

scriptdir=$(dirname $(greadlink -f "$0"))
app=$(dirname "$scriptdir")

echo "复制配置文件..."
\cp "${scriptdir}/asset/image.Dockerfile"   "${app}/Dockerfile"
\cp "${scriptdir}/asset/image.dockerignore" "${app}/.dockerignore"

echo "开始打包基础镜像..."
docker build -t "${game_name}-base:latest" "${app}" --build-arg game_name=${game_name}

echo "删除配置"
rm "${app}/Dockerfile" -f
rm "${app}/.dockerignore" -f

# echo "进入 docker 容器"
# docker run --name ${game_name}-base -it ${game_name}-base 
# docker rm ${game_name}-base