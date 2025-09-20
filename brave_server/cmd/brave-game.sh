#!/bin/bash
starttime=$(date +%Y-%m-%d\ %H:%M:%S)
echo $starttime
game_name="brave"
. docker-image.sh ${game_name}
. docker-game.sh ${game_name}
. docker-publish.sh ${game_name} "root@120.26.68.58"
starttime=$(date +%Y-%m-%d\ %H:%M:%S)
echo $starttime