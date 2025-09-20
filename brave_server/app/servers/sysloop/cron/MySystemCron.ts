import { Application, getLogger } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { DBInfo } from "../../../data/database/DBInfo";
import { E_GameConfig } from "../../../data/defs/com/E_GameConfig";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { SDArena } from "../../../data/server/SDArena";
import { SDServer } from "../../../data/server/SDServer";
import { SDWorldBoss } from "../../../data/server/SDWorldBoss";
import { SystemPlayer } from "../../../data/struct/SystemPlayer";
import { LockerUtils } from "../../../utils/LockerUtils";

export default function (app: Application) {
    return new MySystemCron(app);
}



export class MySystemCron {

    /**inc 恢复 */
    protected incIdInited = false;

    constructor(private app: Application) {

    }


    /**
     * 执行
     */
    public async process() {

        const session = null;
        const idList = await SDServer.getActiveServerIdList(this.app, session);

        for (let i = 0; i < idList.length; i++) {

            const serverId = idList[i];

            await LockerUtils.process(
                this.app,
                session,
                [DBInfo.create().init(E_DBType.SystemPlayer, serverId)],
                async (datas: DBInfo[], needSave: DBInfo[]) => {
                    const nowTime = ITimer.getServerTime();
                    let sysPlayer: SystemPlayer = datas[0].classData;

                    if (!sysPlayer) {       //首次创建
                        sysPlayer = SystemPlayer.create();
                        const newDb = DBInfo.create().init(E_DBType.SystemPlayer, serverId);
                        newDb.classData = sysPlayer;
                        needSave.push(newDb);
                    }

                    if (sysPlayer.updateCount >= E_TimeConfig.Day) {
                        sysPlayer.updateCount = 0;
                    }

                    //处理回调
                    const updateCount = sysPlayer.updateCount;

                    //参数初始化
                    if (sysPlayer.serverCreateTime === 0) {
                        sysPlayer.serverCreateTime = nowTime;
                        sysPlayer.updateCount++;
                    }

                    if (sysPlayer.serverId === 0) {
                        sysPlayer.serverId = serverId;             //TODO 新服务器需要通过gm设置
                        sysPlayer.serverName = '大麦' + serverId;
                        sysPlayer.updateCount++;
                    }

                    if (!this.incIdInited) {
                        await this.recoverIncId();
                        this.incIdInited = true;
                    }

                    //处理流程
                    {
                        await SDWorldBoss.sysUpdate(this.app, session, sysPlayer, nowTime);         //世界boss
                        await SDArena.sysUpdate(this.app, session, sysPlayer, nowTime);             //竞技场
                    }

                    //检测数据变化
                    return updateCount !== sysPlayer.updateCount;
                },
                null,
                300,
                E_TimeConfig.Second * 30,
            );
        }
    }


    /**
     * 恢复自增id
     */
    private async recoverIncId() {

        const mysql = this.app.get(E_GameConfig.DB_MYSQL_NAME);
        const incStep = 100;
        const serverId = 0;

        //user
        {
            const key = E_GameConfig.INC_ID_USER;
            const sql = mysql.format('SELECT MAX(`user_id`) FROM `user`;');
            const r: any[] = await mysql.query(sql);
            if (r && r.length > 0) {
                const maxId = Number(r[0]['MAX(`user_id`)']);
                const redisIdv = await this.app.rpc.data.RedisUtils.getSS(null, serverId, key);
                const rid = Number(redisIdv);
                if (maxId > rid) {
                    await this.app.rpc.data.RedisUtils.setSS(null, serverId, key, maxId + incStep);
                    getLogger('sys').warn('设置 user 的 inc id到' + (maxId + incStep));
                }
            }
        }

        //player
        {
            const key = E_GameConfig.INC_ID_PLAYER;
            const sql = mysql.format('SELECT MAX(`id`) FROM `player`;');
            const r: any[] = await mysql.query(sql);
            if (r && r.length > 0) {
                const maxId = Number(r[0]['MAX(`id`)']);
                const redisIdv = await this.app.rpc.data.RedisUtils.getSS(null, serverId, key);
                const rid = Number(redisIdv);
                if (maxId > rid) {
                    await this.app.rpc.data.RedisUtils.setSS(null, serverId, key, maxId + incStep);
                    getLogger('sys').warn('设置 player 的 inc id到' + (maxId + incStep));
                }
            }
        }

        //battle
        {
            const key = E_GameConfig.INC_ID_BATTLE;
            const sql = mysql.format('SELECT MAX(`id`) FROM `battle`;');
            const r: any[] = await mysql.query(sql);
            if (r && r.length > 0) {
                const maxId = Number(r[0]['MAX(`id`)']);
                const redisIdv = await this.app.rpc.data.RedisUtils.getSS(null, serverId, key);
                const rid = Number(redisIdv);
                if (maxId > rid) {
                    await this.app.rpc.data.RedisUtils.setSS(null, serverId, key, maxId + incStep);
                    getLogger('sys').warn('设置 battle 的 inc id到' + (maxId + incStep));
                }
            }
        }

    }
}