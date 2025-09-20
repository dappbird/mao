import { Byte } from '../../api/io/Byte';



/**角色需要的服务器相关信息属性枚举*/
export const enum E_PlayerServer {
	/**服务器创建时间*/
	CREATE_TIME,
	/**服务器id*/
	SERVER_ID,
	/**服务器名*/
	SERVER_NAME,
	/**创建时的服务器id*/
	CREATE_SERVER_ID,
	/**枚举数量*/
	EnumCount
}


/**角色需要的服务器相关信息*/
export class PlayerServer {
	/**缓存池*/
	private static POOL: PlayerServer[] = [];

	/**创建入口*/
	public static create(json?: string): PlayerServer {
		const c = this.POOL.pop() || new PlayerServer();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**服务器创建时间 (long)*/
	protected _createTime: number;
	/**服务器id (long)*/
	protected _serverId: number;
	/**服务器名*/
	protected _serverName: string;
	/**创建时的服务器id (long)*/
	protected _createServerId: number;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (PlayerServer.POOL.indexOf(this) === -1) {
			PlayerServer.POOL.push(this);
		}
	}

	/**服务器创建时间*/
	public get createTime() {
		return this._createTime;
	}


	/**服务器创建时间*/
	public set createTime(v: number) {
		this._createTime = v;
	}


	/**服务器id*/
	public get serverId() {
		return this._serverId;
	}


	/**服务器id*/
	public set serverId(v: number) {
		this._serverId = v;
	}


	/**服务器名*/
	public get serverName() {
		return this._serverName;
	}


	/**服务器名*/
	public set serverName(v: string) {
		this._serverName = v;
	}


	/**创建时的服务器id*/
	public get createServerId() {
		return this._createServerId;
	}


	/**创建时的服务器id*/
	public set createServerId(v: number) {
		this._createServerId = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_PlayerServer): any {
		switch (k) {
			case E_PlayerServer.CREATE_TIME: return this._createTime;
			case E_PlayerServer.SERVER_ID: return this._serverId;
			case E_PlayerServer.SERVER_NAME: return this._serverName;
			case E_PlayerServer.CREATE_SERVER_ID: return this._createServerId;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_PlayerServer, v: any): void {
		switch (k) {
			case E_PlayerServer.CREATE_TIME: this._createTime = v; break;
			case E_PlayerServer.SERVER_ID: this._serverId = v; break;
			case E_PlayerServer.SERVER_NAME: this._serverName = v; break;
			case E_PlayerServer.CREATE_SERVER_ID: this._createServerId = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//服务器创建时间
		this._createTime = 0;
		//服务器id
		this._serverId = 0;
		//服务器名
		this._serverName = '';
		//创建时的服务器id
		this._createServerId = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._createTime) {
			json.createTime = this._createTime;
		}
		if (this._serverId) {
			json.serverId = this._serverId;
		}
		if (this._serverName) {
			json.serverName = this._serverName;
		}
		if (this._createServerId) {
			json.createServerId = this._createServerId;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.createTime) {
			this._createTime = json.createTime;
		}
		if (json.serverId) {
			this._serverId = json.serverId;
		}
		if (json.serverName) {
			this._serverName = json.serverName;
		}
		if (json.createServerId) {
			this._createServerId = json.createServerId;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeLongNumber(this._createTime);
		byte.writeLongNumber(this._serverId);
		byte.writeString(this._serverName);
		byte.writeLongNumber(this._createServerId);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._createTime = byte.readLongNumber();
		this._serverId = byte.readLongNumber();
		this._serverName = byte.readString();
		this._createServerId = byte.readLongNumber();
		return this;
	}


	/**克隆*/
	public clone(): PlayerServer {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = PlayerServer.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: PlayerServer): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._createTime !== other._createTime) {
			updates.push(E_PlayerServer.CREATE_TIME, this._createTime);
		}
		if (this._serverId !== other._serverId) {
			updates.push(E_PlayerServer.SERVER_ID, this._serverId);
		}
		if (this._serverName !== other._serverName) {
			updates.push(E_PlayerServer.SERVER_NAME, this._serverName);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
