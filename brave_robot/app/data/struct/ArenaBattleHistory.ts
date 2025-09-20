import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**竞技场战斗历史记录属性枚举*/
export const enum E_ArenaBattleHistory {
	/**开始时间*/
	START_TIME = 0,
	/**战斗记录<战斗时间, 战斗id>*/
	BATTLE = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**竞技场战斗历史记录*/
export class ArenaBattleHistory {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_ARENA_BATTLE_HISTORY_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_ARENA_BATTLE_HISTORY_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: ArenaBattleHistory[] = [];

	/**创建入口*/
	public static create(json?: string): ArenaBattleHistory {
		const c = this.POOL.pop() || new ArenaBattleHistory();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**开始时间 (long)*/
	protected _startTime: number;
	/**战斗记录<战斗时间, 战斗id> (long, long)*/
	protected _battle: HashMap<number, number> = null;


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
		if (ArenaBattleHistory.POOL.indexOf(this) === -1) {
			ArenaBattleHistory.POOL.push(this);
		}
	}

	/**开始时间*/
	public get startTime() {
		return this._startTime;
	}


	/**开始时间*/
	public set startTime(v: number) {
		this._startTime = v;
	}


	/**设置战斗记录<战斗时间, 战斗id>*/
	public putBattle(k: number, v: number): number {
		const ov = this._battle.put(k, v);
		return ov || 0;
	}


	/**获取战斗记录<战斗时间, 战斗id>*/
	public getBattle(k: number) {
		return this._battle.get(k) || 0;
	}


	/**删除战斗记录<战斗时间, 战斗id>*/
	public removeBattle(k: number): number {
		const ov = this._battle.remove(k);
		return ov || 0;
	}


	/**获取战斗记录<战斗时间, 战斗id>映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getBattleKeys(): number[] {
		return this._battle.getKeys();
	}


	/**获取战斗记录<战斗时间, 战斗id>映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getBattleValues(): number[] {
		return this._battle.getValues();
	}


	/**清空战斗记录<战斗时间, 战斗id>映射表*/
	public clearBattleMap(): void {
		this._battle.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_ArenaBattleHistory): any {
		switch (k) {
			case E_ArenaBattleHistory.START_TIME: return this._startTime;
			case E_ArenaBattleHistory.BATTLE: return this._battle;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_ArenaBattleHistory, v: any): void {
		switch (k) {
			case E_ArenaBattleHistory.START_TIME: this._startTime = v; break;
			case E_ArenaBattleHistory.BATTLE: this._battle = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//开始时间
		this._startTime = 0;
		//战斗记录<战斗时间, 战斗id>
		if (this._battle) {
			this._battle.clear();
		}
		else {
			this._battle = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._startTime) {
			json.startTime = this._startTime;
		}
		if (this._battle.size() > 0) {
			const ks = this._battle.getKeys();
			const vs = this._battle.getValues();
			json.battle = [ks, vs];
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
		if (json.startTime) {
			this._startTime = json.startTime;
		}
		if (json.battle) {
			const ks: number[] = json.battle[0];
			const vs: number[] = json.battle[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._battle.setKeyAndValueList(ks, vs);
			}
			else if (json.battle.getKeys && json.battle.getValues) {	//结构体
				const ks2 = json.battle.getKeys();
				const vs2 = json.battle.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._battle.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeLongNumber(this._startTime);
		//战斗记录<战斗时间, 战斗id>
		{
			const ks = this._battle.getKeys();
			const vs = this._battle.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeLongNumber(ks[i]);
				byte.writeLongNumber(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._startTime = byte.readLongNumber();
		//战斗记录<战斗时间, 战斗id>
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readLongNumber();
				const v = byte.readLongNumber();
				this._battle.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): ArenaBattleHistory {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = ArenaBattleHistory.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = ArenaBattleHistory.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//开始时间
			if (idx === E_ArenaBattleHistory.START_TIME) {
				const oldv = this._startTime;
				this._startTime = us[i + 1];
				IAsync.dispatch(eventID, idx, this._startTime, oldv);
				i += 2;
				continue;
			}

			//战斗记录<战斗时间, 战斗id>
			if (idx === E_ArenaBattleHistory.BATTLE) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putBattle(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in ArenaBattleHistory with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: ArenaBattleHistory): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._startTime !== other._startTime) {
			updates.push(E_ArenaBattleHistory.START_TIME, this._startTime);
		}

		//战斗记录<战斗时间, 战斗id>
		{
			const idx = E_ArenaBattleHistory.BATTLE;
			const ks1 = this._battle.getKeys();
			const ks2 = other._battle.getKeys();
			const vs1 = this._battle.getValues();
			const vs2 = other._battle.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getBattle(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getBattle(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(ArenaBattleHistory.TOTAL_EVENT_ID, this.getV(0));
	}

}
