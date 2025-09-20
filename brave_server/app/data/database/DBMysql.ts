import { Application, getLogger } from "pinus";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_DBType } from "../defs/data_base/E_DBType";
import { DBData } from "./DBData";
import { DBInfo } from "./DBInfo";
import { DBBattle } from "./sql/DBBattle";
import { DBCommonRecord } from "./sql/DBCommonRecord";
import { DBMail } from "./sql/DBMail";
import { DBPlayer } from "./sql/DBPlayer";
import { DBPlayerSnapshot } from "./sql/DBPlayerSnapshot";
import { DBRoleList } from "./sql/DBRoleList";
import { DBSystemPlayer } from "./sql/DBSystemPlayer";
import { DBUser } from "./sql/DBUser";


/**
 * 等待存储-mysql
 */
export class DBMysql extends DBData {

    /**
     * 存储数据
     * @param app 
     * @param _info 
     * @returns 
     */
    public async saveData(
        app: Application,
        _info: DBInfo
    ): Promise<boolean> {

        const info = _info.clone();
        const mysql = app.get(E_GameConfig.DB_MYSQL_NAME);

        try {
            switch (info.dbType) {
                case E_DBType.User:
                    await DBUser.save(mysql, info.dbJsonData);
                    break;

                case E_DBType.RoleList:
                    await DBRoleList.save(mysql, info.dbJsonData);
                    break;

                case E_DBType.Player:
                    await DBPlayer.save(mysql, info);
                    break;

                case E_DBType.PlayerSnapshot:
                    await DBPlayerSnapshot.save(mysql, info);
                    break;

                case E_DBType.Mail:
                    await DBMail.save(mysql, info);
                    break;

                case E_DBType.SystemPlayer:
                    await DBSystemPlayer.save(mysql, info);
                    break;

                case E_DBType.Battle:
                    await DBBattle.save(mysql, info);
                    break;

                case E_DBType.CommonRecord:
                    await DBCommonRecord.save(mysql, info);
                    break;

                default:
                    getLogger('db').error('sql load unknown type = ' + info.dbType + '.');
                    break;
            }

            return true;
        }
        catch (e) {
            getLogger('db').error(e);
            return false;
        }
        finally {
            info.destroy();
        }
    }


    /**
     * 载入数据
     * @param app 
     * @param info 
     * @returns 
     */
    public async loadData(
        app: Application,
        info: DBInfo
    ): Promise<string> {

        const mysql = app.get(E_GameConfig.DB_MYSQL_NAME);
        let jsonv: string = null;

        switch (info.dbType) {
            case E_DBType.User:
                jsonv = await DBUser.load(mysql, info.mainKey as string, info.subKey as string);
                break;

            case E_DBType.RoleList:
                jsonv = await DBRoleList.load(mysql, info.mainKey as number);
                break;

            case E_DBType.Player:
                jsonv = await DBPlayer.load(mysql, info.mainKey as number);
                break;

            case E_DBType.PlayerSnapshot:
                jsonv = await DBPlayerSnapshot.load(mysql, info.mainKey as number);
                break;

            case E_DBType.Mail:
                jsonv = await DBMail.load(mysql, info.mainKey as number);
                break;

            case E_DBType.SystemPlayer:
                jsonv = await DBSystemPlayer.load(mysql, info.mainKey as number);
                break;

            case E_DBType.Battle:
                jsonv = await DBBattle.load(mysql, info.mainKey as number);
                break;

            case E_DBType.CommonRecord:
                jsonv = await DBCommonRecord.load(mysql, info.mainKey as number, info.subKey as number);
                break;

            default:
                getLogger('db').error('DBUtils load unknown type = ' + info.dbType + '.');
                break;
        }

        return jsonv;
    }


    /**移除数据 */
    public async removeData(
        app: Application,
        data: DBInfo
    ): Promise<boolean> {
        return true;
    }
}