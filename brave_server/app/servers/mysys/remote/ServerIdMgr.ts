import { Application } from "pinus";
import { HashMap } from "../../../api/struct/HashMap";


export default function (app: Application) {
    return new ServerIdMgr(app);
}



/**
 * 聊天服工具
 */
export class ServerIdMgr {

    /**serverId chatServer 映射表 */
    private chatServerMap: HashMap<number, string> = null;
    /**管理的服务器 */
    private chatServerIdListMap: HashMap<string, number[]> = null;

    /**随机服务器映射表 */
    private randomServerMap: HashMap<string, string> = null;
    /**随机服务器管理 */
    private randomKeyListMap: HashMap<string, string[]> = null;



    constructor(private app: Application) {
        const serverType = app.getServerType();
        if (serverType !== 'mysys') {
            return;
        }

        this.chatServerMap = new HashMap<number, string>();
        this.chatServerIdListMap = new HashMap<string, number[]>();

        this.randomServerMap = new HashMap<string, string>();
        this.randomKeyListMap = new HashMap<string, string[]>();
    }


    /**
     * 获取指定的服务器id
     * @param serverId 
     */
    public async getChatServerName(serverId: number): Promise<string> {
        const servers = this.app.getServersByType('chat');
        let serverName = this.chatServerMap.get(serverId);
        let idx = -1;

        //服务器出错可能暂停，存在的情况下，要判定是否可用
        if (serverName) {
            for (let i = servers.length - 1; i >= 0; i--) {
                if (servers[i].id === serverName) {
                    idx = i;
                    break;
                }
            }
        }

        if (-1 === idx) {
            let minCount = 9999999;
            for (let i = servers.length - 1; i >= 0; i--) {
                let list = this.chatServerIdListMap.get(servers[i].id);
                if (!list) {
                    list = [];
                    this.chatServerIdListMap.put(servers[i].id, list);
                }
                if (list.length < minCount) {
                    minCount = list.length;
                    idx = i;
                    if (0 >= minCount) {
                        break;
                    }
                }
            }

            serverName = servers[idx].id;
            this.chatServerMap.put(serverId, serverName);

            //存入
            const list = this.chatServerIdListMap.get(serverName);
            if (-1 === list.indexOf(serverId)) {
                list.push(serverId);
            }
        }

        return serverName;
    }


    /**
    * 获取服务器名
    * @param key 
    * @param serverType 
    * @returns 
    */
    public async getRandomServerName(
        key: string,
        serverType: string
    ): Promise<string> {

        const finalKey = serverType + '_._._' + key;
        const serverList = this.app.getServersByType(serverType);
        let serverName = this.randomServerMap.get(finalKey);
        let idx = -1;

        //服务器出错可能暂停，存在的情况下，要判定是否可用
        if (serverName) {
            for (let i = serverList.length - 1; i >= 0; i--) {
                if (serverList[i].id === serverName) {
                    idx = i;
                    break;
                }
            }
        }

        if (-1 === idx) {
            let minCount = 9999999;
            for (let i = serverList.length - 1; i >= 0; i--) {
                let list = this.randomKeyListMap.get(serverList[i].id);
                if (!list) {
                    list = [];
                    this.randomKeyListMap.put(serverList[i].id, list);
                }
                if (list.length < minCount) {
                    minCount = list.length;
                    idx = i;
                    if (0 >= minCount) {
                        break;
                    }
                }
            }

            serverName = serverList[idx].id;
            this.randomServerMap.put(finalKey, serverName);

            //存入
            const list = this.randomKeyListMap.get(serverName);
            if (-1 === list.indexOf(finalKey)) {
                list.push(finalKey);
            }
        }

        return serverName;
    }

}