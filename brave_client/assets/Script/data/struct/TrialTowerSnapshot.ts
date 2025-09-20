import { Byte } from '../../api/io/Byte';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**试练塔属性枚举*/
export const enum E_TrialTowerSnapshot {
	/**当前id*/
	STAGE_ID = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**试练塔*/
export class TrialTowerSnapshot {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_TRIAL_TOWER_SNAPSHOT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_TRIAL_TOWER_SNAPSHOT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: TrialTowerSnapshot[] = [];

	/**创建入口*/
	public static create(json?: string): TrialTowerSnapshot {
		const c = this.POOL.pop() || new TrialTowerSnapshot();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**当前id (uint32)*/
	protected _stageId: number;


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
		if (TrialTowerSnapshot.POOL.indexOf(this) === -1) {
			TrialTowerSnapshot.POOL.push(this);
		}
	}

	/**当前id*/
	public get stageId() {
		return this._stageId;
	}


	/**当前id*/
	public set stageId(v: number) {
		this._stageId = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_TrialTowerSnapshot): any {
		switch (k) {
			case E_TrialTowerSnapshot.STAGE_ID: return this._stageId;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_TrialTowerSnapshot, v: any): void {
		switch (k) {
			case E_TrialTowerSnapshot.STAGE_ID: this._stageId = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//当前id
		this._stageId = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._stageId) {
			json.stageId = this._stageId;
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
		if (json.stageId) {
			this._stageId = json.stageId;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._stageId);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._stageId = byte.readUint32();
		return this;
	}


	/**克隆*/
	public clone(): TrialTowerSnapshot {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = TrialTowerSnapshot.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = TrialTowerSnapshot.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//当前id
			if (idx === E_TrialTowerSnapshot.STAGE_ID) {
				const oldv = this._stageId;
				this._stageId = us[i + 1];
				IAsync.dispatch(eventID, idx, this._stageId, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in TrialTowerSnapshot with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: TrialTowerSnapshot): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._stageId !== other._stageId) {
			updates.push(E_TrialTowerSnapshot.STAGE_ID, this._stageId);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(TrialTowerSnapshot.TOTAL_EVENT_ID, this.getV(0));
	}

}
