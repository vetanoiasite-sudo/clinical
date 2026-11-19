using System.Linq.Expressions;
using NewGarasClinical.Infrastructure.DBContext;

namespace NewGarasClinical.Infrastructure.Repositories
{
    public class BaseRepository<T, TKey> : IBaseRepository<T, TKey> where T : class
    {
        protected readonly ClinicalDbContext _context;

        public BaseRepository(ClinicalDbContext context)
        {
            _context = context;
        }

        public IEnumerable<T> GetAll() => _context.Set<T>().ToList();

        public T GetById(TKey id) => _context.Set<T>().Find(id);

        public async Task<T> GetByIdAsync(TKey id) => await _context.Set<T>().FindAsync(id);

        public T Find(Expression<Func<T, bool>> criteria) => _context.Set<T>().FirstOrDefault(criteria);

        public IEnumerable<T> FindAll(Expression<Func<T, bool>> criteria) => _context.Set<T>().Where(criteria).ToList();

        public IQueryable<T> FindAllQueryable(Expression<Func<T, bool>> criteria) => _context.Set<T>().Where(criteria).AsQueryable();

        public PagedList<T> FindAllPaging(Expression<Func<T, bool>> criteria, int? currentPage, int? numberOfItemsPerPage)
        {
            IQueryable<T> query = _context.Set<T>().Where(criteria);
            int cp = currentPage.GetValueOrDefault() > 0 ? currentPage.Value : 1;
            int pageSize = numberOfItemsPerPage.GetValueOrDefault() > 0 ? numberOfItemsPerPage.Value : 100;
            return PagedList<T>.Create(query, cp, pageSize);
        }

        public T Add(T entity)
        {
            _context.Set<T>().Add(entity);
            return entity;
        }

        public T Update(T entity)
        {
            _context.Set<T>().Update(entity);
            return entity;
        }

        public void Delete(T entity) => _context.Set<T>().Remove(entity);

        public bool Any(Expression<Func<T, bool>> predicate) => _context.Set<T>().Any(predicate);
    }
}
