import { getLogger } from "pinus";
import { Mysql } from "../../../dao/mysql/Mysql";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";
import { Role } from "../../struct/Role";
import { RoleList } from "../../struct/RoleList";



/**数据库-角色 */
const enum E_DBIndex {
    /**玩家id */
    PlayerID = 'player_id',
    /**用户id */
    UserID = 'user_id',
    /**服务器id */
    ServerID = 'server_id',
    /**昵称 */
    Nickname = 'nick_name',
}


/**
 * sql数据-用户
 */
export abstract class DBRoleList {


    /**
     * 保存数据-角色列表
     * @param mysql 
     * @param data 
     */
    public static async save(mysql: Mysql, data: string): Promise<boolean> {
        const roleList = RoleList.create(data);
        const userID = roleList.userId;
        const vs = roleList.getRoleList();
        const list: string[] = [];

        for (let i = vs.length - 1; i >= 0; i--) {
            const role = vs[i];
            list.push(mysql.format('REPLACE INTO `role` VALUES (?, ?, ?, ?);',
                role.playerId,
                userID,
                role.serverId,
                role.nickname
            ));
        }

        try {
            await mysql.query(list);
            // getLogger('db').info('save role id = ' + userID + ' success.');
            return true;
        }
        catch (e) {
            getLogger('db').warn('save role list user_id = ' + userID + ' faild.');
            ExceptionUtils.defaultLog(e);
            return false;
        }
        finally {
            roleList.destroy();
        }
    }


    /**
     * 载入用户列表-数据库
     * @param mysql 
     * @param userId 
     * @returns 
     */
    public static async load(mysql: Mysql, userId: number): Promise<string> {
        
        const sql = mysql.format('SELECT * FROM `role` WHERE `user_id` = ?;',
            userId
        );

        let r: any[] = await mysql.query(sql);
        if (!r) {
            return null;
        }

        const list = RoleList.create();
        list.userId = userId;

        for (let i = 0, len = r.length; i < len; i++) {
            const info = r[i];
            const role = Role.create();
            role.playerId = info[E_DBIndex.PlayerID];
            role.serverId = info[E_DBIndex.ServerID];
            role.nickname = info[E_DBIndex.Nickname];
            list.addRole(role);
        }

        const jsonv = list.stringify(true);
        list.destroy();

        return jsonv;
    }
}