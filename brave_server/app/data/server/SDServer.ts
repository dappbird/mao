import { Application, FrontendOrBackendSession } from "pinus";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { DBInfo } from "../database/DBInfo";
import { DBUtils } from "../database/DBUtils";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_DBType } from "../defs/data_base/E_DBType";
import { Player } from "../struct/Player";
import { SystemPlayer } from "../struct/SystemPlayer";


/**
 * 数据-服务器信息
 */
export abstract class SDServer {

    /**
     * 开服时间
     * @param player 
     */
    public static getServerCreateTime(player: Player): number {
        if (player) {
            return player.server.createTime;
        }
        return 0;
    }


    /**
     * 过去的时间
     * @param player 
     * @param now 
     */
    public static getPassDay(
        player: Player,
        now = ITimer.getServerTime()
    ): number {
        const creatTime = this.getServerCreateTime(player);
        const ct = TimerUtils.getDayZeroTime(creatTime);
        const nt = TimerUtils.getDayZeroTime(now);
        const day = Math.floor((nt - ct) / E_TimeConfig.Day);
        return day;
    }


    /**
     * 一周里边的第几天
     * @param player 
     * @param now 
     * @returns 
     */
    public static getPassWeekDay(player: Player, now = ITimer.getServerTime()): number {
        const day = this.getPassDay(player, now);
        return day % 7;
    }


    //client-export-end (客户端以下代码不导出)




    /**
     * 获取服务器名
     * @param app 
     * @param session 
     * @param serverId 
     */
    public static async getFinalServerName(
        app: Application,
        session: FrontendOrBackendSession,
        serverId: number
    ) {
        const sysPlayer = await this.getSystemPlayer(app, session, serverId);
        let serverName = '';

        if (sysPlayer) {
            serverName = sysPlayer.serverName;
            sysPlayer.destroy();
        }

        return serverName;
    }


    /**
     * 获取系统玩家
     * @param app 
     * @param session 
     * @param serverId
     * @returns 
     */
    public static async getSystemPlayer(
        app: Application,
        session: FrontendOrBackendSession,
        serverId: number
    ) {

        serverId = this.getFinalServerId(serverId);

        const info = DBInfo.create().init(E_DBType.SystemPlayer, serverId);
        await DBUtils.load(app, session, info);
        DBUtils.parse(info);

        const sysPlayer: SystemPlayer = info.classData;

        info.classData = null;
        info.destroy();

        return sysPlayer;
    }


    /**
     * 重置相关系统信息
     * @param app 
     * @param player 
     */
    public static async resetServerInfo(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        const sysPlayer = await this.getSystemPlayer(app, session, player.server.serverId);
        player.server.createTime = sysPlayer.serverCreateTime;
        player.server.serverName = sysPlayer.serverName;
    }



    /**
    * 获取当前服务器id
    * @param app 
    * @param session 
    * @returns 
    */
    public static async getActiveServerIdList(
        app: Application,
        session: FrontendOrBackendSession
    ) {
        //TODO 目前只开一个服
        return [1];
    }


    /**
     * 获取玩家当前所属的服务器id
     * @param playerOrServerId 
     * @returns 
     */
    public static getFinalServerId(playerOrServerId: Player | number) {

        let cid = 0;
        if (playerOrServerId instanceof Player) {
            cid = playerOrServerId.server.createServerId;
        }
        else {
            cid = playerOrServerId;
        }

        //TODO 通过初始化id走合服判定

        return cid || 1;
    }

}