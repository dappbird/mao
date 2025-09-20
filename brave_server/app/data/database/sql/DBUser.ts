import { getLogger } from "pinus";
import { Mysql } from "../../../dao/mysql/Mysql";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";
import { User } from "../../struct/User";


/**数据库-玩家 */
const enum E_DBIndex {
    /**用户id */
    UserID = 'user_id',
    /**用户id */
    Password = 'password',
}


/**
 * sql数据-用户
 */
export abstract class DBUser {


    /**
     * 存数据
     * @param mysql 
     * @param data 
     */
    public static async save(mysql: Mysql, data: string): Promise<boolean> {

        const user = User.create(data);
        const list: string[] = [];

        //迎新
        list.push(mysql.format('REPLACE INTO `user` VALUES (?, ?, ?, ?);',
            user.userId,
            user.account,
            user.password,
            user.channel
        ));

        try {
            await mysql.query(list);
            // getLogger('db').info('save user id = ' + UserID + ' success.');
            return true;
        }
        catch (e) {
            getLogger('db').warn('save user id = ' + user.userId + ' faild.');
            ExceptionUtils.defaultLog(e);
            return false;
        }
        finally {
            user.destroy();
        }
    }


    /**
     * 载入
     * @param mysql 
     * @param account 
     * @param channel 
     * @returns 
     */
    public static async load(mysql: Mysql, account: string, channel: string): Promise<string> {
        
        const sql = mysql.format('SELECT * FROM `user` WHERE `account` = ? AND `channel` = ? LIMIT 1;',
            account,
            channel
        );

        const r: any[] = await mysql.query(sql);
        if (!r || r.length === 0) {
            return null;
        }

        const info = r[0];
        const user = User.create();

        user.userId = info[E_DBIndex.UserID];
        user.password = info[E_DBIndex.Password];
        user.account = account;
        user.channel = channel;

        const strv = user.stringify(true);
        user.destroy();

        return strv;
    }
}