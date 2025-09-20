#!/bin/bash

game_name="$1"
server=$2
workdir=$(pwd)
scriptdir=$(dirname $(greadlink -f "$0"))
appdir=$(dirname "$scriptdir")


echo "编译项目..."
rm "${appdir}/dist" -rf
cd $appdir
npx tsc
node ./copy.js


# 打包 tar

archive="$(date +%Y-%m-%d_%H-%M-%S).tar"
# 打包结果的名称
archive_name="brave_server/archive/${archive}"

if [ -f "./${archive_name}" ]
then
    echo "删除旧文件: rm ./${archive_name}"
    rm "./${archive_name}"
fi

# 进入上级目录，以便于使用相对目录打包
cd ..

# tar -cvf "./${archive_name}" \
tar -cf "./${archive_name}" \
    --exclude="./brave_server/.vscode" \
    --exclude="./brave_server/archive" \
    --exclude="./brave_server/cmd" \
    --exclude="./brave_server/node_modules" \
    "./brave_server"

# 打包 tar 结束


# 上传压缩包

scp "./${archive_name}"  "${server}:/root/"

ssh "$server" "tar -xvf ./${archive}"


# 还原工作目录
cd $workdir