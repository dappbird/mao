import { getLogger } from "pinus";
import { Mysql } from "../../../dao/mysql/Mysql";
import { DBInfo } from "../DBInfo";



/**数据库索引 （需要保持与数据库顺序一致）*/
const enum E_DBIndex {
    /**玩家标识 */
    PlayerID = 'id',
    /**内容 */
    Jsonv = 'jsonv'
}



/**
 * sql数据-系统角色
 */
export abstract class DBSystemPlayer {

    /**
     *  载入
     * @param mysql 
     * @param playerID 
     * @returns 
     */
    public static async load(mysql: Mysql, playerID: number) {

        const sql = mysql.format('SELECT * FROM `system_player` where `id` = ?;', playerID);
        const r: any[] = await mysql.query(sql);
        if (!r || r.length === 0) {
            return null;
        }

        const info = r[0];
        const jsonv = info[E_DBIndex.Jsonv];
        return jsonv;
    }


    /**
     * 存储
     * @param mysql 
     * @param info 
     * @returns 
     */
    public static async save(mysql: Mysql, info: DBInfo): Promise<boolean> {

        if (!info || !info.dbJsonData || info.dbJsonData.length === 0) {
            return;
        }

        const infoList: DBInfo[] = [];
        const sqlList: string[] = [];
        infoList.push(info);
        this.getSaveSql(mysql, infoList, sqlList);

        //run
        try {
            await mysql.query(sqlList);
            // getLogger('db').info('save player id = ' + key + ' success.');
            return true;
        }
        catch (e) {
            getLogger('db').warn('save system player data faild.');
            return false;
        }
    }



    /**
     * 获取存储sql语句
     * @param mysql 
     * @param playerList 
     * @param list 
     */
    private static getSaveSql(mysql: Mysql, playerList: DBInfo[], list: string[]): void {
        
        let addSql = 'REPLACE INTO `system_player` VALUES ';

        for (let i = 0, len = playerList.length; i < len; i++) {
            const player = playerList[i];
            const playerID: number = player.mainKey as number;
            const jsonv = player.dbJsonData;

            if (i > 0) {
                addSql += ','
            }

            addSql += mysql.format('(?, ?)',
                playerID,
                jsonv
            );
        }

        list.push(addSql + ';');
    }
}