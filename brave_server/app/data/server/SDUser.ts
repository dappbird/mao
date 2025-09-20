import { Application, FrontendOrBackendSession } from "pinus";
import { LockerUtils } from "../../utils/LockerUtils";
import { DBInfo } from "../database/DBInfo";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_DBType } from "../defs/data_base/E_DBType";
import { User } from "../struct/User";



/**
 * 数据-玩家
 */
export abstract class SDUser {

    //client-export-end (客户端以下代码不导出)


    /**
     * 获取用户
     * @param app 
     * @param session 
     * @param account 
     * @param channel 
     * @returns 
     */
    public static async getUser(app: Application, session: FrontendOrBackendSession, account: string, channel: string): Promise<string> {
        let user: string = null;

        await LockerUtils.process(
            app,
            session,
            [DBInfo.create().init(E_DBType.User, account, channel)],
            async (datas: DBInfo[]) => {
                user = datas[0].dbJsonData;
                return false;
            }
        );

        return user;
    }


    /**
     * 注册
     * @param app 
     * @param session 
     * @param account 
     * @param channel 
     * @param password 
     * @returns 
     */
    public static async register(
        app: Application,
        session: FrontendOrBackendSession,
        account: string,
        channel: string,
        password: string
    ): Promise<number> {

        let code = Number.MAX_SAFE_INTEGER;
        let userId = 0;

        const success = await LockerUtils.process(
            app,
            session,
            [DBInfo.create().init(E_DBType.User, account, channel)],
            async (datas: DBInfo[]) => {

                if (datas[0].dbJsonData) {
                    code = -1;  //玩家已存在  
                    return false;
                }

                //注册成功
                userId = await app.rpc.data.RedisUtils.incID(session, 0, E_GameConfig.INC_ID_USER);

                const user = User.create();
                user.userId = userId;
                user.account = account;
                user.channel = channel;
                user.password = password;

                //存储
                datas[0].classData = user;

                return true;
            }
        );

        if (code !== Number.MAX_SAFE_INTEGER) {
            return code;
        }
        else {
            return success ? userId : -2;
        }
    }
}