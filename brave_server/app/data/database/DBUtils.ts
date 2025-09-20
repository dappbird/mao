import { Application, FrontendOrBackendSession, getLogger } from "pinus";
import { E_DBType } from "../defs/data_base/E_DBType";
import { SDServer } from "../server/SDServer";
import { BattleDatabase } from "../struct/BattleDatabase";
import { Player } from "../struct/Player";
import { PlayerSnapshot } from "../struct/PlayerSnapshot";
import { RoleList } from "../struct/RoleList";
import { SystemPlayer } from "../struct/SystemPlayer";
import { User } from "../struct/User";
import { DBInfo } from "./DBInfo";



/**
 * 数据-工具
 */
export abstract class DBUtils {

    /**
     * 获取key
     * @param info 
     */
    public static getDataKey(info: DBInfo) {
        switch (info.dbType) {
            case E_DBType.User: return 'USER._.' + info.mainKey + '._.' + info.subKey;
            case E_DBType.RoleList: return 'ROLE._.LIST._.' + info.mainKey;
            case E_DBType.Player: return 'PLAYER._.' + info.mainKey;
            case E_DBType.PlayerSnapshot: return 'PLAYER._.SNAPSHOT._.' + info.mainKey;
            case E_DBType.Mail: return 'MAIL._.' + info.mainKey;
            case E_DBType.SystemPlayer: return 'SYSTEM._.PLAYER._.' + info.mainKey;
            case E_DBType.Battle: return 'BATTLE._.' + info.mainKey;
            case E_DBType.CommonRecord: return 'COMMON_RECORD._.' + info.mainKey + '._.' + info.subKey;
            default:
                getLogger('db').error('DBUtils getKey unknown type = ' + info.dbType + '.');
                return 'brave_unknown_' + info.dbType;
        }
    }


    /**
     * 获取表名
     * @param info 
     */
    public static getMapName(info: DBInfo): string {
        return 'brave_map_' + info.dbType;
    }


    /**
     * 载入数据
     * @param app 
     * @param session 
     * @param info 
     * @returns 
     */
    public static async load(
        app: Application,
        session: FrontendOrBackendSession,
        info: DBInfo
    ): Promise<boolean> {

        if (!info || info.dbType >= E_DBType.EnumCount) {
            return false;
        }

        const jsonv = await app.rpc.data.DataUtils.loadData(session, info);
        if (jsonv) {
            info.dbJsonData = jsonv;
            return true;
        }

        return false;
    }


    /**
     * 存储数据
     * @param app 
     * @param session 
     * @param info 
     * @returns 
     */
    public static async save(
        app: Application,
        session: FrontendOrBackendSession,
        info: DBInfo
    ): Promise<boolean> {

        if (!info) {
            return true;
        }

        if (info.classData) {
            info.dbJsonData = info.classData.stringify(true);
        }
        if (!info.dbJsonData || info.dbJsonData.length === 0) {
            return true;
        }
        const success = await app.rpc.data.DataUtils.saveData(session, info);
        return success;
    }


    /**
     * 反序列化
     * @param info 
     */
    public static parse(info: DBInfo): void {

        if (!info
            || !info.dbJsonData
            || info.dbJsonData.length === 0) {
            return;
        }

        switch (info.dbType) {
            case E_DBType.User:
                info.classData = User.create().parse(info.dbJsonData);
                break;

            case E_DBType.RoleList:
                info.classData = RoleList.create().parse(info.dbJsonData);
                break;

            case E_DBType.Player:
                {
                    const p = info.classData = Player.create().parse(info.dbJsonData);
                    p.server.serverId = SDServer.getFinalServerId(p.server.serverId);
                }
                break;

            case E_DBType.PlayerSnapshot:
                {
                    const p = info.classData = PlayerSnapshot.create().parse(info.dbJsonData);
                    p.server.serverId = SDServer.getFinalServerId(p.server.serverId);
                }
                break;

            case E_DBType.Mail:   //一般只用于发给前端，不需要反系列化
                //TODO info.clsData = OriginalMail.create().parse(info.data);
                break;

            case E_DBType.SystemPlayer:
                info.classData = SystemPlayer.create().parse(info.dbJsonData);
                break;

            case E_DBType.Battle:
                info.classData = BattleDatabase.create().parse(info.dbJsonData);
                break;

            case E_DBType.CommonRecord:
                // 通用类型，无法具像化
                break;

            default:
                getLogger('db').error('DBUtils parse unknown type = ' + info.dbType + '.');
                break;
        }
    }


    /**
    * 序列化
    * @param info 
    * @param clearClassData
    */
    public static stringify(info: DBInfo, clearClassData: boolean): void {

        if (!info || !info.classData) {
            return;
        }

        switch (info.dbType) {
            case E_DBType.User:
                info.dbJsonData = (info.classData as User).stringify(true);
                break;

            case E_DBType.RoleList:
                info.dbJsonData = (info.classData as RoleList).stringify(true);
                break;

            case E_DBType.Player:
                info.dbJsonData = (info.classData as Player).stringify(true);
                break;

            case E_DBType.PlayerSnapshot:
                info.dbJsonData = (info.classData as PlayerSnapshot).stringify(true);
                break;

            case E_DBType.Mail:
                //TODO info.data = (info.clsData as OriginalMail).stringify(true);
                break;

            case E_DBType.SystemPlayer:
                info.dbJsonData = (info.classData as SystemPlayer).stringify(true);
                break;

            case E_DBType.Battle:
                info.dbJsonData = (info.classData as BattleDatabase).stringify(true);
                break;

            case E_DBType.CommonRecord:
                if (!info.dbJsonData) {
                    getLogger('db').error('DBUtils  common record must stringify before save = ' + info.subKey + '.');
                }
                break;

            default:
                getLogger('db').error('DBUtils stringify unknown type = ' + info.dbType + '.');
                break;
        }

        if (clearClassData) {
            info.classData = null;
        }
    }

}