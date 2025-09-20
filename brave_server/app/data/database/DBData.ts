import { Application, FrontendOrBackendSession } from "pinus";
import { ITimer } from "../../api/timer/ITimer";
import { DoubleLinkedNode } from "../../utils/DoubleLinkNode";
import { DBInfo } from "./DBInfo";
import { DBUtils } from "./DBUtils";



/**
 * 等待存储
 */
export abstract class DBData {

    /**缓存池 */
    protected static readonly POOL: DoubleLinkedNode<DBInfo>[] = [];

    /**需要存储的对象映射表 */
    protected readonly saveMap: { [key: string]: DoubleLinkedNode<DBInfo> } = {};
    /**需要存储的对象链表 */
    protected readonly saveHead = new DoubleLinkedNode<DBInfo>();

    /**存储延迟 */
    protected saveDelay = 0;
    /**上一级存储 */
    protected prevSave: DBData = null;
    /**下一级存储 */
    protected nextSave: DBData = null;


    /**
     * 构造函数
     * @param saveDelay 
     * @param nextSave 
     */
    public constructor(saveDelay: number, nextSave: DBData) {
        this.saveDelay = saveDelay;
        this.nextSave = nextSave;
        if (nextSave) {
            nextSave.prevSave = this;
        }
    }


    /**
     * 加载数据
     * @param app 
     * @param session 
     * @param info 
     * @returns 
     */
    public async getDataByLoad(
        app: Application,
        session: FrontendOrBackendSession,
        info: DBInfo
    ): Promise<string> {

        let jsonv = await this.loadData(app, info);
        if (jsonv) {
            const m = DBInfo.create().init(info.dbType, info.mainKey, info.subKey);
            m.dbJsonData = jsonv;
            await DBUtils.save(app, session, m);
            m.destroy();
        }

        if (!jsonv && this.nextSave) {
            jsonv = await this.nextSave.getDataByLoad(app, session, info);
        }

        return jsonv;
    }


    /**
     * 获取值
     * @param app 
     * @param key 
     * @returns 
     */
    public getWaitSave(app: Application, key: string): string {
        const node = this.saveMap[key];
        if (node) {
            return node.data.dbJsonData;
        }
        if (this.nextSave) {
            return this.nextSave.getWaitSave(app, key);
        }
        return null;
    }


    /**
     * 添加存储
     * @param info 
     */
    public addWaitSave(info: DBInfo): void {
        const key = DBUtils.getDataKey(info);
        let node = this.saveMap[key];
        if (node) {
            if (node.data.dbJsonData === info.dbJsonData) {
                node.data.needSave = true;
                return;     //数据没有变更过
            }
            node.data.dbJsonData = info.dbJsonData;
            node.removeSelf();
        }
        else {
            const ni = DBInfo.create().init(info.dbType, info.mainKey, info.subKey, info.dbJsonData);
            node = DBData.POOL.pop() || new DoubleLinkedNode<DBInfo>();
            node.data = ni;
            this.saveMap[key] = node;
        }

        //更新时间并放置到队列末位
        node.data.needSave = true;
        node.data.updateTime = ITimer.getServerTime();
        this.saveHead.addPrev(node);

        //数据在本级更新，下一级存储先不用存了。。。
        if (this.nextSave) {
            this.nextSave.removeWaitSave(key, true);
        }
    }


    /**
     * 移除存储
     * @param key 
     * @param removeNextSaveWait 
     */
    protected removeWaitSave(key: string, removeNextSaveWait: boolean): void {
        const node = this.saveMap[key];
        if (node) {
            node.data.needSave = false;
        }
        if (removeNextSaveWait && this.nextSave) {
            this.nextSave.removeWaitSave(key, removeNextSaveWait);
        }
    }


    /**
     * 执行存储
     * @param app 
     * @param dt 
     */
    public async processSave(
        app: Application,
        dt: number
    ): Promise<void> {

        const nowTime = ITimer.getServerTime();
        const head = this.saveHead;
        let node = head.next;

        try {

            while (node !== head) {
                //不需要存储
                if (!node.data.needSave) {
                    const destroyNode = node;
                    node = node.next;

                    //释放
                    const key = DBUtils.getDataKey(destroyNode.data);
                    delete this.saveMap[key];

                    destroyNode.removeSelf();
                    destroyNode.data.destroy();
                    destroyNode.data = null;

                    if (-1 === DBData.POOL.indexOf(destroyNode)) {
                        DBData.POOL.push(destroyNode);
                    }

                    continue;
                }

                //频繁更新的先不存，如果第一个时间都没到，那后面的更不可能到时
                if (this.saveDelay > 0
                    && (nowTime - node.data.updateTime) < this.saveDelay) {
                    node = head;
                    break;
                }

                //每次选一个
                break;
            }

            //存储
            if (node !== head) {
                const info = node.data;
                const saveData = info.dbJsonData;
                const success = await this.saveData(app, info);

                if (success
                    && info.needSave
                    && saveData === info.dbJsonData) {      //如果数据被更改过，就不执行删除操作

                    info.needSave = false;

                    //丢给下级存储
                    if (this.nextSave) {
                        this.nextSave.addWaitSave(info);
                    }
                    //上级存储可移除
                    if (this.prevSave) {
                        await this.prevSave.removeData(app, info);
                    }
                }
            }
        }
        finally {
            //启动下一次循环
            setTimeout(() => {
                this.processSave(app, dt);
            }, dt);
        }
    }


    /**存储数据 */
    public abstract saveData(app: Application, info: DBInfo): Promise<boolean>;
    /**加载数据 */
    public abstract loadData(app: Application, info: DBInfo): Promise<string>;
    /**移除数据 */
    public abstract removeData(app: Application, info: DBInfo): Promise<boolean>;
}