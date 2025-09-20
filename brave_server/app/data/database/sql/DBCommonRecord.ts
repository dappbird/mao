import { getLogger } from "pinus";
import { Mysql } from "../../../dao/mysql/Mysql";
import { DBInfo } from "../DBInfo";



/**数据库索引 （需要保持与数据库顺序一致）*/
const enum E_DBIndex {
    /**主类型 */
    MainType = 'type',
    /**次id */
    SubId = 'id',
    /**内容 */
    Jsonv = 'jsonv'
}



/**
 * sql数据-通用存储
 */
export abstract class DBCommonRecord {

    
    /**
     * 载入
     * @param mysql 
     * @param type 
     * @param id 
     * @returns 
     */
    public static async load(mysql: Mysql, type: number, id: number) {
        
        const sql = mysql.format('SELECT * FROM `common_record` where `type` = ? and `id` = ?;', type, id);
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

        const sql = mysql.format('REPLACE INTO `common_record` VALUES (?, ?, ?);', info.mainKey, info.subKey, info.dbJsonData);

        //run
        try {
            await mysql.query(sql);
            return true;
        }
        catch (e) {
            getLogger('db').warn('save common record data faild.');
            return false;
        }
    }
}