import { Application, FrontendOrBackendSession } from "pinus";
import { HashMap } from "../../../api/struct/HashMap";
import { ServerIdMgr } from "./ServerIdMgr";
import { Locker } from "./Locker";


export default function (app: Application) {
    return new SidMgr(app);
}

// UserRpc的命名空间自动合并
declare global {
    interface UserRpc {
        mysys: {
            // 一次性定义一个类自动合并到UserRpc中
            SidMgr: RemoterClass<FrontendOrBackendSession, SidMgr>;
            Locker: RemoterClass<FrontendOrBackendSession, Locker>;
            ServerIdMgr: RemoterClass<FrontendOrBackendSession, ServerIdMgr>;
        };
    }
}


/**
 * 数据工具
 */
export class SidMgr {

    /**uid sid 映射表 */
    private uidSidMap: HashMap<string, string> = null;

    constructor(private app: Application) {
        const serverType = app.getServerType();
        if (serverType === 'mysys') {
            this.uidSidMap = new HashMap<string, string>();
        }
    }



    /**
     * 添加映射
     * @param uid 
     * @param sid 
     */
    public async add(uid: string, sid: string): Promise<void> {
        this.uidSidMap.put(uid, sid);
    }


    /**
    * 移除映射
    * @param uid 
    */
    public async remove(uid: string): Promise<void> {
        this.uidSidMap.remove(uid);
    }


    /**
     * 获取映射
     * @param uid 
     * @returns 
     */
    public async getSid(uid: string): Promise<string> {
        const sid = this.uidSidMap.get(uid);
        return sid;
    }

}