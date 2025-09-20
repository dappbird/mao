import { getLogger } from "pinus";
import { Mysql } from "../../../dao/mysql/Mysql";
import { DBInfo } from "../DBInfo";


/**数据库索引 （需要保持与数据库顺序一致）*/
const enum E_DBIndex {
    /**玩家标识 */
    ID = 'id',
    /**内容 */
    Jsonv = 'jsonv'
}



/**
 * sql数据-邮件详情
 */
export abstract class DBMail {

    /**
     *  载入
     * @param mysql 
     * @param mailID 
     * @returns 
     */
    public static async load(mysql: Mysql, mailID: number) {
        const sql = mysql.format('SELECT * FROM `mail` where `id` = ?;', mailID);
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

        const sql = mysql.format('REPLACE INTO `mail` VALUES (?, ?);', info.mainKey, info.dbJsonData);

        //run
        try {
            await mysql.query(sql);
            return true;
        }
        catch (e) {
            getLogger('db').warn('save mail data faild.');
            return false;
        }
    }
}