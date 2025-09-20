#!/bin/bash
starttime=$(date +%Y-%m-%d\ %H:%M:%S)
echo $starttime
game_name="brave_test"
. docker-image.sh ${game_name}
. docker-game.sh ${game_name}
. docker-publish.sh ${game_name} "root@42.192.84.224"
starttime=$(date +%Y-%m-%d\ %H:%M:%S)
echo $starttime
