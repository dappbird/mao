import { Application, FrontendOrBackendSession } from "pinus";
import { LockerUtils } from "../../utils/LockerUtils";
import { DBInfo } from "../database/DBInfo";
import { DBUtils } from "../database/DBUtils";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_DBType } from "../defs/data_base/E_DBType";
import { Role } from "../struct/Role";
import { RoleList } from "../struct/RoleList";



/**
 * 数据-角色
 */
export abstract class SDRole {

    //client-export-end (客户端以下代码不导出)


    /**
     * 获取玩家角色列表
     * @param app 
     * @param session 
     * @param userId 
     * @returns 
     */
    public static async getUserRoleList(
        app: Application,
        session: FrontendOrBackendSession,
        userId: number
    ) {
        const info = DBInfo.create().init(E_DBType.RoleList, userId);
        const success = await DBUtils.load(app, session, info);
        if (!success) {
            return null;
        }
        DBUtils.parse(info);
        const roleList: RoleList = info.classData;
        info.classData = null;
        info.destroy();

        return roleList;
    }


    /**
     * 创建新角色
     * @param app 
     * @param session 
     * @param userId 
     * @param serverId 
     * @param nickname 
     * @returns 0-成功，-1-名称重复，-2-创建失败，-3-保存数据失败
     */
    public static async create(
        app: Application,
        session: FrontendOrBackendSession,
        userId: number,
        serverId: number,
        nickname: string
    ): Promise<number> {

        let code = 0;
        let newPlayerId = -1;

        //角色列表
        const success = await LockerUtils.process(
            app,
            session,
            [DBInfo.create().init(E_DBType.RoleList, userId)],
            async (datas: DBInfo[]) => {

                //重名判定
                const succ = await app.rpc.data.RedisUtils.hsetnx(session, 0, E_GameConfig.UNIQUE_ID_NICKNAME, nickname, userId + '');
                if (!succ) {
                    code = -1;
                    return false;
                }

                //分配玩家id
                newPlayerId = await app.rpc.data.RedisUtils.incID(session, 0, E_GameConfig.INC_ID_PLAYER);
                if (newPlayerId <= 0) {
                    code = -2;
                    return false;
                }

                //新角色
                const newRole = Role.create();
                newRole.playerId = newPlayerId;
                newRole.serverId = serverId;
                newRole.nickname = nickname;

                //添加到角色列表
                let rl: RoleList = null;
                if (datas[0].classData) {
                    rl = datas[0].classData;
                }
                else {
                    rl = RoleList.create();
                    rl.userId = userId;
                    datas[0].classData = rl;
                }
                rl.addRole(newRole);

                return true;
            }
        );

        if (code === 0) {
            return success ? newPlayerId : -3;
        }

        return code;
    }
}