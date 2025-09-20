import { Application } from "pinus";
import { DBData } from "./DBData";
import { DBInfo } from "./DBInfo";


/**
 * 等待存储-内存
 */
export class DBMemory extends DBData {


    /**
     * 存储数据
     * @param app 
     * @param info 
     * @returns 
     */
    public async saveData(
        app: Application,
        info: DBInfo
    ): Promise<boolean> {
        return true;
    }


    /**
     * 载入数据
     * @param app 
     * @param data 
     * @returns 
     */
    public async loadData(
        app: Application,
        data: DBInfo
    ): Promise<string> {
        return null;
    }


    /**移除数据 */
    public async removeData(
        app: Application,
        data: DBInfo
    ): Promise<boolean> {
        return true;
    }
}