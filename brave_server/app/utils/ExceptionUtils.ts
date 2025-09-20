import { getLogger } from "pinus";
import { Mysql } from "../dao/mysql/Mysql";
import { E_GameConfig } from "../data/defs/com/E_GameConfig";
import { E_MsgCode } from "../data/defs/proto/E_MsgCode";


/**
 * 异常工具
 */
export abstract class ExceptionUtils {


    /**
     * 默认异常处理
     * @param e 
     * @returns 
     */
    public static defaultRespone(e: any) {
        if (!e[Mysql.ERR_FLAG]) {
            getLogger('rpc').error(e);
            // return {
            //     c: E_MsgCode.RpcErrpr,
            //     m: e
            // };
            throw e;
        }
        else {
            // getLogger('sql').error(e);
            return {
                c: E_MsgCode.SqlError,
                m: e
            };
        }
    }

    /**
     * 默认异常写入
     * @param e 
     * @returns 
     */
    public static defaultLog(e: any) {
        if (!e[Mysql.ERR_FLAG]) {
            getLogger('rpc').error(e);
            throw e;
        }
    }


    /**
     * 添加错误信息标记
     * @param msg 
     */
    public static addMsgErrorInfo(msg: any): any {
        msg[E_GameConfig.MSG_PROCESS_ERROR] = true;
        return msg;
    }


    /**
    * 移除错误信息标记
    * @param msg 
    */
    public static removeMsgErrorInfo(msg: any): any {
        msg[E_GameConfig.MSG_PROCESS_ERROR] = undefined;
        return msg;
    }

    
    /**
     * 是否有错误信息标记
     * @param msg 
     * @returns 
     */
    public static isMsgHaveErrorInfo(msg: any): boolean {
        return msg[E_GameConfig.MSG_PROCESS_ERROR] !== undefined;
    }
}